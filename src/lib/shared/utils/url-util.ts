import { LabelDefinitionSchema, type LabelDefinition } from '#lib/input/schemas/general-schemas.ts';
import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';

export const USER_INPUT_PARAM_NAME = 'input';

// current version of the encoding: base64url of the deflated UTF-8 JSON
const VERSION_PREFIX = '01';

const MAX_PARAM_LENGTH = 1000;
const MAX_JSON_LENGTH = 2000;

/**
 * Encodes the label into a url safe string.
 */
export const encodeLabel = (label: LabelDefinition): string =>
	VERSION_PREFIX + toBase64Url(deflateSync(strToU8(JSON.stringify(label)), { level: 9 }));

/**
 * Decodes a label created by encodeLabel. All texts are normalized to NFC.
 * @returns undefined if the param can't be decoded, is too long or doesn't match a label schema
 */
export const decodeLabel = (param: string | null | undefined): LabelDefinition | undefined => {
	if (!param?.startsWith(VERSION_PREFIX) || param.length > MAX_PARAM_LENGTH) {
		return undefined;
	}

	try {
		const json = strFromU8(inflateSync(fromBase64Url(param.slice(VERSION_PREFIX.length))));
		if (json.length > MAX_JSON_LENGTH) {
			return undefined;
		}
		const result = LabelDefinitionSchema.safeParse(JSON.parse(json));
		return result.success ? normalizeTexts(result.data) : undefined;
	} catch {
		return undefined;
	}
};

// helpers

/**
 * Encodes the bytes with btoa and makes the result url safe.
 */
const toBase64Url = (bytes: Uint8Array): string =>
	btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');

/**
 * Reverts toBase64Url: restores the standard base64 characters and decodes the text back into bytes with atob.
 */
const fromBase64Url = (text: string): Uint8Array =>
	Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));

/**
 * Normalizes all texts of the label to NFC, so characters that can be stored in more than one way are always stored the same.
 */
const normalizeTexts = (label: LabelDefinition): LabelDefinition =>
	Object.fromEntries(
		Object.entries(label).map(([key, value]) => [
			key,
			typeof value === 'string' ? value.normalize('NFC') : value
		])
	) as LabelDefinition;

import { LABEL_HEIGHT, LABEL_WIDTH } from '#lib/generation/general/label-dimensions.ts';
import { globalGenerator } from '#lib/generation/util/global-generator-util.ts';
import { PNG_MIME_TYPE, serializeToPng } from '#lib/exporter/util/png-export-util.ts';
import type { LabelDefinition } from '#lib/input/schemas/general-schemas.ts';
import { getFonts, loadFonts } from '#lib/shared/font-store.svelte.ts';
import { LRUCache } from '#lib/shared/utils/lru-cache.ts';

const THUMBNAIL_WIDTH = 480;

const THUMBNAIL_CACHE_SIZE = 150;

// frees the memory behind the thumbnail's url
const releaseThumbnail = (_: string, thumbnail: Promise<string>): void => {
	thumbnail.then((url) => URL.revokeObjectURL(url)).catch(() => undefined);
};

// object urls of the drawn thumbnails, by label
const thumbnails = new LRUCache<string, Promise<string>>(THUMBNAIL_CACHE_SIZE, releaseThumbnail);

// thumbnails are drawn one after another, so the page stays responsive
let queue: Promise<unknown> = Promise.resolve();

/**
 * Returns the url of a black and white thumbnail of the label.
 * Each label is drawn once while it stays in the cache, later calls get the same thumbnail.
 */
export const getLabelThumbnail = (label: LabelDefinition): Promise<string> => {
	const key = JSON.stringify(label);
	const cached = thumbnails.get(key);
	if (cached) {
		return cached;
	}

	// give the page a chance to handle input before each thumbnail
	const thumbnail = queue
		.then(() => new Promise((resolve) => setTimeout(resolve)))
		.then(() => drawLabelThumbnail(label));
	queue = thumbnail.catch(() => undefined);
	thumbnails.set(key, thumbnail);
	thumbnail.catch(() => thumbnails.delete(key));

	return thumbnail;
};

// helpers
const drawLabelThumbnail = async (label: LabelDefinition): Promise<string> => {
	await loadFonts();

	const { elements } = globalGenerator.generateLayout(label, getFonts()!);
	const png = await serializeToPng(
		elements.map(({ element2D, position }) => ({ shape: element2D.shape, position })),
		{ width: LABEL_WIDTH, height: LABEL_HEIGHT },
		THUMBNAIL_WIDTH
	);

	return URL.createObjectURL(new Blob([png.buffer as ArrayBuffer], { type: PNG_MIME_TYPE }));
};

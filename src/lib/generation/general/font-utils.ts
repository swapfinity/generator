import opentype from 'opentype.js';
// @ts-ignore
import type { Geom2 } from '@jscad/modeling/src/geometries/geom2';

import overpassRegularFontUrl from '#lib/assets/Overpass-Regular.ttf?url';
import overpassBoldFontUrl from '#lib/assets/Overpass-Bold.ttf?url';
import overpassExtraBoldFontUrl from '#lib/assets/Overpass-ExtraBold.ttf?url';

import * as jscad from '@jscad/modeling';
const { transforms, geometries } = jscad;

// number of line segments per curve if they are not calculated per curve
const FIXED_CURVE_SEGMENTS = 32;
// maximum distance in mm between a curve and its line segments
const CURVE_TOLERANCE = 0.005;

/**
 * Creates the centered 2D geometry of the given text.
 * @param text
 * @param font
 * @param size font height in mm
 * @param adaptiveCurves whether the number of line segments is calculated per curve or fixed
 */
export function createText(
	text: string,
	font: opentype.Font,
	size: number,
	adaptiveCurves: boolean
) {
	const path = createPath(text, font, size);

	const contours = flattenPath(path, adaptiveCurves);
	const text2D: Geom2 = polygonFromPoints(contours);
	// convert the coordinates from ttf y to openjscad y
	const text2DYMirrored = transforms.mirrorY(text2D);

	const text2DCentered = transforms.center({ axes: [true, true, true] }, text2DYMirrored);

	return text2DCentered;
}

export const createPath = (text: string, font: opentype.Font, size = 10) => {
	return font.getPath(text, 0, 0, size, { kerning: true });
};

/**
 * Returns the number of line segments needed to stay within the tolerance.
 * Splitting a curve into n segments makes its deviation n^2 times smaller.
 * @param deviation maximum distance in mm between the curve and a single straight line
 */
const getSegmentCount = (deviation: number): number =>
	Math.max(1, Math.ceil(Math.sqrt(deviation / CURVE_TOLERANCE)));

function flattenPath(path: opentype.Path, adaptiveCurves: boolean): [number, number][][] {
	const polygons: [number, number][][] = [];

	let contourPoints: [number, number][] = [];
	let cursor: [number, number] | undefined;

	for (const cmd of path.commands) {
		switch (cmd.type) {
			case 'M':
				// start new contour
				if (contourPoints.length) polygons.push(contourPoints);
				contourPoints = [];
				cursor = [cmd.x, cmd.y];
				break;

			case 'L':
				cursor = [cmd.x, cmd.y];
				contourPoints.push(cursor);
				break;

			case 'Q': {
				if (!cursor) break;
				const q0 = cursor;
				// Wang's formula
				// 0.25 * |p0 - 2 * p1 + p2|: how far the curve is from a straight line
				const qSegments = adaptiveCurves
					? getSegmentCount(
							0.25 * Math.hypot(q0[0] - 2 * cmd.x1 + cmd.x, q0[1] - 2 * cmd.y1 + cmd.y)
						)
					: FIXED_CURVE_SEGMENTS;
				for (let i = 1; i <= qSegments; i++) {
					const t = i / qSegments;
					const x = (1 - t) * (1 - t) * q0[0] + 2 * (1 - t) * t * cmd.x1 + t * t * cmd.x;
					const y = (1 - t) * (1 - t) * q0[1] + 2 * (1 - t) * t * cmd.y1 + t * t * cmd.y;
					cursor = [x, y];
					contourPoints.push([x, y]);
				}
				break;
			}

			case 'C': {
				if (!cursor) break;
				const c0 = cursor;
				// Wang's formula
				// 0.75 * max(|p0 - 2 * p1 + p2|, |p1 - 2 * p2 + p3|): how far the curve is at most from a straight line
				const cSegments = adaptiveCurves
					? getSegmentCount(
							0.75 *
								Math.max(
									Math.hypot(c0[0] - 2 * cmd.x1 + cmd.x2, c0[1] - 2 * cmd.y1 + cmd.y2),
									Math.hypot(cmd.x1 - 2 * cmd.x2 + cmd.x, cmd.y1 - 2 * cmd.y2 + cmd.y)
								)
						)
					: FIXED_CURVE_SEGMENTS;
				for (let i = 1; i <= cSegments; i++) {
					const t = i / cSegments;
					const x =
						(1 - t) ** 3 * c0[0] +
						3 * (1 - t) ** 2 * t * cmd.x1 +
						3 * (1 - t) * t ** 2 * cmd.x2 +
						t ** 3 * cmd.x;
					const y =
						(1 - t) ** 3 * c0[1] +
						3 * (1 - t) ** 2 * t * cmd.y1 +
						3 * (1 - t) * t ** 2 * cmd.y2 +
						t ** 3 * cmd.y;
					cursor = [x, y];
					contourPoints.push([x, y]);
				}
				break;
			}

			// finish path
			case 'Z':
				break;
		}
	}

	if (contourPoints.length) polygons.push(contourPoints);

	return polygons;
}

function polygonFromPoints(paths: [number, number][][]): Geom2 {
	const allSides: [[number, number], [number, number]][] = [];

	paths.forEach((points) => {
		for (let i = 0; i < points.length; i++) {
			const p1 = points[i];
			const p2 = points[(i + 1) % points.length];
			allSides.push([p1, p2]);
		}
	});

	return geometries.geom2.create(allSides);
}

export const loadFont = async (fontUrl: string): Promise<opentype.Font> => {
	const response = await fetch(fontUrl);
	const buffer = await response.arrayBuffer();
	return opentype.parse(buffer);
};

export const loadOverpassRegularFont = async (): Promise<opentype.Font> => {
	return loadFont(overpassRegularFontUrl);
};

export const loadOverpassBoldFont = async (): Promise<opentype.Font> => {
	return loadFont(overpassBoldFontUrl);
};

export const loadOverpassExtraBoldFont = async (): Promise<opentype.Font> => {
	return loadFont(overpassExtraBoldFontUrl);
};

export interface Fonts {
	regular: opentype.Font;
	bold: opentype.Font;
	extraBold: opentype.Font;
}

export const loadAllFonts = async (): Promise<Fonts> => {
	const [regular, bold, extraBold] = await Promise.all([
		loadOverpassRegularFont(),
		loadOverpassBoldFont(),
		loadOverpassExtraBoldFont()
	]);
	return { regular, bold, extraBold };
};

const fontCacheKeys = new WeakMap<opentype.Font, number>();
let nextFontCacheKey = 0;

/**
 * Returns a key that is unique for the given font object at runtime.
 */
const getFontCacheKey = (font: opentype.Font): number => {
	let key = fontCacheKeys.get(font);
	if (key === undefined) {
		key = nextFontCacheKey++;
		fontCacheKeys.set(font, key);
	}
	return key;
};

export const createTextCacheKey = (text: string, font: opentype.Font, size: number): string =>
	`${getFontCacheKey(font)}|${size}|${text.normalize('NFC')}`;

import * as jscad from '@jscad/modeling';
import type { Geom2 } from '@jscad/modeling/src/geometries/types';

export const PNG_MIME_TYPE = 'image/png';

const DEFAULT_PNG_WIDTH = 960;

export type PngShape = {
    shape: Geom2;
    /** distance from the origin in mm */
    position: [x: number, y: number];
};

/**
 * Generates a black and white png of the given shapes.
 * @param shapes
 * @param area size of the drawn area in mm, centered to the origin
 * @param pngWidth width of the png in pixels, the height follows from the area
 */
export const serializeToPng = async (
    shapes: PngShape[],
    area: { width: number; height: number },
    pngWidth = DEFAULT_PNG_WIDTH
): Promise<Uint8Array> => {
    const pngHeight = Math.round(pngWidth * area.height / area.width);
    const canvas = new OffscreenCanvas(pngWidth, pngHeight);
    const context = canvas.getContext('2d')!;

    context.fillStyle = 'white';
    context.fillRect(0, 0, pngWidth, pngHeight);

    // draw in mm: origin in the center, y pointing up
    context.translate(pngWidth / 2, pngHeight / 2);
    context.scale(pngWidth / area.width, -pngHeight / area.height);
    context.fillStyle = 'black';

    for (const { position: [x, y], shape } of shapes) {
        // all outlines of a shape are one path, so that holes stay white
        context.beginPath();
        for (const outline of jscad.geometries.geom2.toOutlines(shape)) {
            outline.forEach(([pointX, pointY], i) => context[i === 0 ? 'moveTo' : 'lineTo'](x + pointX, y + pointY));
            context.closePath();
        }
        context.fill();
    }

    const blob = await canvas.convertToBlob({ type: PNG_MIME_TYPE });
    return new Uint8Array(await blob.arrayBuffer());
};

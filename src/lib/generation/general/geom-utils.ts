import geom2 from "@jscad/modeling/src/geometries/geom2";
import type { Geom2 } from "@jscad/modeling/src/geometries/types";
import type { Vec2 } from "@jscad/modeling/src/maths/vec2";
import * as jscad from '@jscad/modeling';
const { measurements, transforms } = jscad;

/**
 * Creates an arc with the given width & height, centered to the origin.
 * @param width 
 * @param height 
 * @param segments 
 * @returns 
 */
export const flatArc = (width = 60, height = 12, segments = 40): Geom2 => {
    const pts: Vec2[] = []

    for (let i = segments; i >= 0; i--) {
        const x = (i / segments) * width - width / 2
        const y = height * (1 - Math.pow(2 * x / width, 2)) - height / 2
        pts.push([x, y])
    }

    return geom2.fromPoints(pts)
}

/**
 * Uniformly scales a geometry so its largest side matches the given size, centered to the origin.
 * @param geometry
 * @param targetSizeInMm
 * @returns
 */
export const fitToBox = (geometry: Geom2, targetSizeInMm: number): Geom2 => {
    const [min, max] = measurements.measureBoundingBox(geometry)
    const largestSide = Math.max(max[0] - min[0], max[1] - min[1])

    if (!Number.isFinite(largestSide) || largestSide === 0) {
        throw new Error("Cannot fit a geometry without a measurable size to a box")
    }

    const scale = targetSizeInMm / largestSide
    const centeredGeometry = transforms.center({ axes: [true, true, true] }, geometry)

    return transforms.scale([scale, scale], centeredGeometry)
}

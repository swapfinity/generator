// Icons are authored in unit space: drawn around the origin at roughly radius 1.
// The exact extents don't matter, fitToBox normalizes every icon to whatever size
// the layout asks for - so proportions are the only thing an author has to get right.
import type { Geom2 } from '@jscad/modeling/src/geometries/types'
import * as jscad from '@jscad/modeling';
const { booleans, primitives } = jscad;

// helpers - consts
const segments = 64

const UNIT_RADIUS = 1
/** distance from the center of a hexagon to the middle of an edge - its thinnest direction */
const HEX_INRADIUS = UNIT_RADIUS * Math.sqrt(3) / 2

const NUT_HOLE_RADIUS = 0.54
const WASHER_HOLE_RADIUS = 0.49

// helpers - generate icon functions
export const generateNutIcon = (): Geom2 => {
    const hexagon = primitives.circle({ radius: UNIT_RADIUS, segments: 6 })
    const hole = primitives.circle({ radius: NUT_HOLE_RADIUS, segments: segments })

    return booleans.subtract(hexagon, hole)
}

export const generateWasherIcon = (): Geom2 => {
    const outerCircle = primitives.circle({ radius: UNIT_RADIUS, segments: segments })
    const hole = primitives.circle({ radius: WASHER_HOLE_RADIUS, segments: segments })

    return booleans.subtract(outerCircle, hole)
}

// helpers - min feature ratios
// Thinnest wall of each icon, as a fraction of the icon's overall size. Expressed as a
// ratio so it survives fitToBox - multiply by the rendered size to get millimeters.
const UNIT_ICON_SIZE = 2 * UNIT_RADIUS

export const NUT_MIN_FEATURE_RATIO = (HEX_INRADIUS - NUT_HOLE_RADIUS) / UNIT_ICON_SIZE
export const WASHER_MIN_FEATURE_RATIO = (UNIT_RADIUS - WASHER_HOLE_RADIUS) / UNIT_ICON_SIZE

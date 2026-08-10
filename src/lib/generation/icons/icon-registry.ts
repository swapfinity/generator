import type { Geom2 } from '@jscad/modeling/src/geometries/types'
import { fitToBox } from '../general/geom-utils'
import {
    generateNutIcon,
    generateWasherIcon,
    NUT_MIN_FEATURE_RATIO,
    WASHER_MIN_FEATURE_RATIO,
} from './icon-gen'

export type IconDefinition = {
    /** shown in the icon picker */
    label: string;
    /** builds the icon in unit space - see icon-gen.ts */
    build: () => Geom2;
    /** thinnest wall as a fraction of the icon's overall size */
    minFeatureRatio: number;
}

/**
 * Single place to register an icon. Adding it makes it appear in the
 * icon picker and become generatable.
 */
export const ICONS = {
    nut: {
        label: "Nut",
        build: generateNutIcon,
        minFeatureRatio: NUT_MIN_FEATURE_RATIO,
    },
    washer: {
        label: "Washer",
        build: generateWasherIcon,
        minFeatureRatio: WASHER_MIN_FEATURE_RATIO,
    },
} satisfies Record<string, IconDefinition>

export type IconId = keyof typeof ICONS
export const NO_ICON = "none"
export type IconType = typeof NO_ICON | IconId

export const DEFAULT_ICON_SIZE = 8.9
export const MAX_ICON_SIZE = 11

/**
 * Below the recommended size the thinnest icons stop reading cleanly - the nut needs
 * ~4.9mm to keep 0.8mm walls. Sizes between min and recommended still generate,
 * they just warn, so going small stays possible but never silent.
 */
export const MIN_ICON_SIZE = 4
export const RECOMMENDED_MIN_ICON_SIZE = 5

/** unvalidated user input can carry a missing or out of range size */
export const clampIconSize = (sizeInMm: unknown): number => {
    if (typeof sizeInMm !== "number" || !Number.isFinite(sizeInMm)) {
        return DEFAULT_ICON_SIZE
    }

    return Math.min(Math.max(sizeInMm, MIN_ICON_SIZE), MAX_ICON_SIZE)
}

/**
 * Guards against icon types that aren't in the registry - unvalidated user input
 * (shared urls, stored packages) can carry a missing or since-removed icon.
 */
export const isIconId = (iconType: unknown): iconType is IconId =>
    typeof iconType === "string" && iconType in ICONS

export const getIcon = (iconId: IconId, sizeInMm: number): Geom2 =>
    fitToBox(ICONS[iconId].build(), sizeInMm)

/** thinnest wall of the icon in mm, once rendered at the given size */
export const getIconMinFeature = (iconId: IconId, sizeInMm: number): number =>
    ICONS[iconId].minFeatureRatio * sizeInMm

// derived input options - keeps the schema in sync with the registry
export const ICON_TYPES = [NO_ICON, ...Object.keys(ICONS)] as [IconType, ...IconType[]]

export const ICON_TYPE_LABELS: Record<IconType, string> = {
    [NO_ICON]: "None",
    ...Object.fromEntries(
        Object.entries(ICONS).map(([id, { label }]) => [id, label])
    ) as Record<IconId, string>,
}

import { z } from "zod";
import {
    DEFAULT_ICON_SIZE,
    ICON_TYPE_LABELS,
    ICON_TYPES,
    MAX_ICON_SIZE,
    MIN_ICON_SIZE,
    NO_ICON,
    RECOMMENDED_MIN_ICON_SIZE,
} from "$lib/generation/icons/icon-registry";

const rowSpacing = "calc(var(--pico-spacing) * 3)"

const iconType = z
    .enum(ICON_TYPES)
    .default(NO_ICON)
    .describe("The type of the icon")
    .meta({
        viewName: "Type",
        labelMap: ICON_TYPE_LABELS,
        rowName: "iconProps",
        rowWeight: 2,
    })

const iconPlacement = z
    .enum(["left", "right"])
    .default("left")
    .describe("The location of the icon")
    .meta({
        viewName: "Placement",
        asRadio: true,
        labelMap: {
            left: "Left",
            right: "Right"
        },
        rowName: "iconProps",
        rowWeight: 1,
        disabledWhen: { field: "iconType", when: NO_ICON },
    })

const iconSize = z
    .number()
    .default(DEFAULT_ICON_SIZE)
    .describe("Icon size in mm")
    .meta({
        viewName: "Size",
        rowName: "iconProps",
        rowWeight: 1,
        disabledWhen: { field: "iconType", when: NO_ICON },
        softMin: RECOMMENDED_MIN_ICON_SIZE,
        softMax: MAX_ICON_SIZE,
        min: MIN_ICON_SIZE,
        max: MAX_ICON_SIZE,
        step: 0.1,
    })

const firstLineFontType = z
    .enum(["regular", "bold", "extraBold"])
    .default("bold")
    .describe("The font type of the text.")
    .meta({
        viewName: "Font Type",
        asRadio: true,
        labelMap: {
            regular: "Regular",
            bold: "Bold",
            extraBold: "Extra Bold",
        },
        rowName: "firstLineFontProps",
        rowWeight: 1,
    });

const firstLineAutoSize = z
    .boolean()
    .default(true)
    .describe("Auto size text.")
    .meta({
        viewName: "Auto Size",
        rowName: "firstLineFontProps",
        rowWeight: 0,
    });

const firstLineFontSize = z
    .number()
    .default(6.5)
    .describe("Font height in mm")
    .meta({
        viewName: "Font Size",
        rowName: "firstLineFontProps",
        rowWeight: 2,
        disabledWhen: { field: "firstLineAutoSize", when: true },
        softMin: 5,
        softMax: 15,
        min: 4,
        max: 20,
        step: 0.1,
    });

const firstLineXOffset = z
    .number()
    .default(0)
    .describe("X offset in mm")
    .meta({
        viewName: "X Offset",
        rowName: "firstLineFontProps",
        rowWeight: 3,
        disabledWhen: { field: "firstLineAutoSize", when: true },
        softMin: -15,
        softMax: 15,
        min: -20,
        max: 20,
        step: 0.1,
    });

const firstLineYOffset = z
    .number()
    .default(0)
    .describe("Y offset in mm")
    .meta({
        viewName: "Y Offset",
        rowName: "firstLineFontProps",
        rowWeight: 3,
        disabledWhen: { field: "firstLineAutoSize", when: true },
        softMin: -15,
        softMax: 15,
        min: -20,
        max: 20,
        step: 0.1,
    });

const secondLineFontType = z
    .enum(["regular", "bold", "extraBold"])
    .default("bold")
    .describe("The font type of the text.")
    .meta({
        viewName: "Font Type",
        asRadio: true,
        labelMap: {
            regular: "Regular",
            bold: "Bold",
            extraBold: "Extra Bold",
        },
        rowName: "secondLineFontProps",
        rowWeight: 1,
    });

const secondLineAutoSize = z
    .boolean()
    .default(true)
    .describe("Auto size text.")
    .meta({
        viewName: "Auto Size",
        rowName: "secondLineFontProps",
        rowWeight: 0,
    });

const secondLineFontSize = z
    .number()
    .default(6.5)
    .describe("Font height in mm")
    .meta({
        viewName: "Font Size",
        rowName: "secondLineFontProps",
        rowWeight: 2,
        disabledWhen: { field: "secondLineAutoSize", when: true },
        softMin: 5,
        softMax: 15,
        min: 4,
        max: 20,
        step: 0.1,
    });

const secondLineXOffset = z
    .number()
    .default(0)
    .describe("X offset in mm")
    .meta({
        viewName: "X Offset",
        rowName: "secondLineFontProps",
        rowWeight: 3,
        disabledWhen: { field: "secondLineAutoSize", when: true },
        softMin: -15,
        softMax: 15,
        min: -20,
        max: 20,
        step: 0.1,
    });

const secondLineYOffset = z
    .number()
    .default(0)
    .describe("Y offset in mm")
    .meta({
        viewName: "Y Offset",
        rowName: "secondLineFontProps",
        rowWeight: 3,
        disabledWhen: { field: "secondLineAutoSize", when: true },
        softMin: -15,
        softMax: 15,
        min: -20,
        max: 20,
        step: 0.1,
    });

export const CustomizableTextLabelSchema = z.object({
    type: z.literal("CUSTOMIZABLE_TEXT").default("CUSTOMIZABLE_TEXT"),
    iconType,
    iconPlacement,
    iconSize,
    firstLine: z.string().default("Label Text").meta({
        viewName: "First Line",
        patterns: [{ pattern: '^.{0,25}$', message: 'Maximum 25 characters' }]
    }),
    firstLineFontWeight: firstLineFontType,
    firstLineAutoSize,
    firstLineFontSize,
    firstLineXOffset,
    firstLineYOffset,
    secondLine: z.string().default("").describe("Additional Line of Text - Optional").meta({
        viewName: "Second Line",
        rowName: "secondLine",
        patterns: [{ pattern: '^.{0,25}$', message: 'Maximum 25 characters' }]
    }),
    secondLineFontWeight: secondLineFontType,
    secondLineAutoSize,
    secondLineFontSize,
    secondLineXOffset,
    secondLineYOffset,
}).meta({
    rows: {
        iconProps: {
            viewName: "Icon Properties",
            collapsible: true,
            spacingBefore: rowSpacing
        },
        firstLineFontProps: {
            viewName: "Extended Properties",
            collapsible: true,
            defaultCollapsed: true,
        },
        secondLine: {
            spacingBefore: rowSpacing,
        },
        secondLineFontProps: {
            viewName: "Extended Properties",
            collapsible: true,
            defaultCollapsed: true,
        },
    }
});

export type CustomizableTextLabel = z.infer<typeof CustomizableTextLabelSchema>;

import opentype from 'opentype.js';
import type { LabelDefinition } from '#lib/input/schemas/general-schemas.ts';
import type { ScrewLabelDefinition } from '#lib/input/schemas/screw-schema.ts';
import { ICON_CIRCLE_RADIUS } from '../screws/screw-drive-icon-gen';
import type { LayoutElement, PartState } from '../types/label-part';
import { calculateFontSizeFor } from './font-size-utils';
import type { Fonts } from './font-utils';
import { LABEL_WIDTH, LABEL_HEIGHT } from './label-dimensions';
import type { LabelElement2DGenerator } from './label-element-2d-gen';
import { GenerationNotifications } from './notifications';

const TEXT_OVERSIZED_WARNING = 'Text too long, displaying at minimum if auto font size'

// custom text
const LABEL_PADDING = 1
const LABEL_LINE_GAP = LABEL_PADDING;

const MIN_CUSTOM_TEXT_TYPE_TEXT_SIZE = 5
const MAX_CUSTOM_TEXT_TYPE_TEXT_SIZE = 8

type LineConfig = {
    text: string;
    font: opentype.Font;
    autoSize: boolean;
    requestedFontSize: number;
    availableWidth: number;
    availableHeight: number;
    baseY: number;
    xOffset: number;
    yOffset: number;
    fieldName: string;
};

// screw
const screwTypeIconAndMainTextXOffset = -0.5
const screwDriveTextSize = 5

const MIN_SCREW_TYPE_TEXT_SIZE = 5
const MAX_SCREW_TYPE_TEXT_SIZE = 6.7

export type LabelLayout = {
    elements: LayoutElement[];
    notifications: GenerationNotifications;
}

/**
 * Creates the layout of the label: what is on it, how big it is and where it goes.
 * @param labelDefinition
 * @param fonts
 * @param element2DGenerator creates the texts and icons
 */
export const createLabelLayout = (labelDefinition: LabelDefinition, fonts: Fonts, element2DGenerator: LabelElement2DGenerator): LabelLayout => {
    switch (labelDefinition.type) {
        case "SCREW": {
            const notifications = new GenerationNotifications();

            const elements: LayoutElement[] = [
                ...createScrewDriveTextAndIcon(labelDefinition, fonts.extraBold, element2DGenerator),
                ...createScrewTypeIconAndMainText(labelDefinition, fonts.extraBold, notifications, element2DGenerator),
            ];

            return { elements, notifications };
        }

        case "CUSTOMIZABLE_TEXT": {
            const firstLinePresent = hasVisibleText(labelDefinition.firstLine)
            const secondLinePresent = hasVisibleText(labelDefinition.secondLine)

            const usableWidth = LABEL_WIDTH - LABEL_PADDING * 2;
            const usableHeight = LABEL_HEIGHT - LABEL_PADDING * 2;
            const lineHeight = secondLinePresent ? (usableHeight - LABEL_LINE_GAP) / 2 : usableHeight;

            const elements: LayoutElement[] = []
            const notifications = new GenerationNotifications();

            // first line
            if (firstLinePresent) {
                const firstLineY = secondLinePresent ? LABEL_HEIGHT / 4 : 0
                const firstLineElement = buildTextLine(
                    {
                        text: labelDefinition.firstLine,
                        font: fonts[labelDefinition.firstLineFontWeight],
                        autoSize: labelDefinition.firstLineAutoSize,
                        requestedFontSize: labelDefinition.firstLineFontSize,
                        availableWidth: usableWidth,
                        availableHeight: lineHeight,
                        baseY: firstLineY,
                        xOffset: labelDefinition.firstLineXOffset,
                        yOffset: labelDefinition.firstLineYOffset,
                        fieldName: 'firstLine',
                    },
                    notifications,
                    element2DGenerator
                )

                elements.push(firstLineElement)
            }

            // second line
            if (secondLinePresent) {
                const secondLineY = -(LABEL_HEIGHT / 4);
                const secondLineElement = buildTextLine(
                    {
                        text: labelDefinition.secondLine,
                        font: fonts[labelDefinition.secondLineFontWeight],
                        autoSize: labelDefinition.secondLineAutoSize,
                        requestedFontSize: labelDefinition.secondLineFontSize,
                        availableWidth: usableWidth,
                        availableHeight: lineHeight,
                        baseY: secondLineY,
                        xOffset: labelDefinition.secondLineXOffset,
                        yOffset: labelDefinition.secondLineYOffset,
                        fieldName: 'secondLine',
                    },
                    notifications,
                    element2DGenerator
                );

                elements.push(secondLineElement);
            }

            return { elements, notifications }
        }
    }
}

const buildTextLine = (
    {
        text,
        font,
        autoSize,
        requestedFontSize,
        availableWidth,
        availableHeight,
        baseY,
        xOffset,
        yOffset,
        fieldName,
    }: LineConfig,
    notifications: GenerationNotifications,
    element2DGenerator: LabelElement2DGenerator
): LayoutElement => {
    const autoCalculatedSize = calculateFontSizeFor(
        text,
        font,
        availableWidth,
        availableHeight,
        MIN_CUSTOM_TEXT_TYPE_TEXT_SIZE,
        MAX_CUSTOM_TEXT_TYPE_TEXT_SIZE,
    );

    const resolvedSize = autoSize ? autoCalculatedSize ?? MIN_CUSTOM_TEXT_TYPE_TEXT_SIZE : requestedFontSize;
    const partState: PartState = autoCalculatedSize === null || (!autoSize && autoCalculatedSize < requestedFontSize)
        ? 'WARN'
        : 'OK';
    if (partState === 'WARN') {
        notifications.add(fieldName, { message: TEXT_OVERSIZED_WARNING, level: 'WARN' });
    }

    const x = autoSize ? 0 : xOffset;
    const y = baseY + (autoSize ? 0 : yOffset);

    return {
        name: fieldName,
        state: partState,
        position: [x, y],
        element2D: element2DGenerator.createText(text, font, resolvedSize),
    };
};

const createScrewTypeIconAndMainText = (
    labelDefinition: ScrewLabelDefinition,
    boldFont: opentype.Font,
    notifications: GenerationNotifications,
    element2DGenerator: LabelElement2DGenerator
): LayoutElement[] => {
    const withScrewTypeText = hasVisibleText(labelDefinition.screwMainText)
    const centerForIcon = getCenterForScrewTypeIcon(withScrewTypeText)
    const icon: LayoutElement = {
        name: 'screwTypeIcon',
        state: 'OK',
        position: centerForIcon,
        element2D: element2DGenerator.createScrewTypeIcon(labelDefinition.screwType),
    };

    if (withScrewTypeText) {
        const calculatedFontSize = calculateFontSizeFor(
            labelDefinition.screwMainText,
            boldFont,
            LABEL_WIDTH / 3 * 2 - 1.5,
            LABEL_HEIGHT / 2,
            MIN_SCREW_TYPE_TEXT_SIZE,
            MAX_SCREW_TYPE_TEXT_SIZE
        )
        const resolvedSize = calculatedFontSize ?? MIN_SCREW_TYPE_TEXT_SIZE;
        const fontPartState: PartState = calculatedFontSize ? 'OK' : 'WARN';
        if (fontPartState === 'WARN') {
            notifications.add('screwMainText', { message: TEXT_OVERSIZED_WARNING, level: 'WARN' });
        }

        const textPosition: [number, number] = [LABEL_WIDTH / 2 - LABEL_WIDTH / 3 + screwTypeIconAndMainTextXOffset, -(LABEL_HEIGHT / 2 - LABEL_HEIGHT / 4)];

        return [
            icon,
            {
                name: 'screwMainText',
                state: fontPartState,
                position: textPosition,
                element2D: element2DGenerator.createText(labelDefinition.screwMainText, boldFont, resolvedSize),
            }
        ];
    }
    else {
        return [icon]
    }
}

const createScrewDriveTextAndIcon = (
    labelDefinition: ScrewLabelDefinition,
    boldFont: opentype.Font,
    element2DGenerator: LabelElement2DGenerator
): LayoutElement[] => {
    const withScrewDriveText = hasVisibleText(labelDefinition.screwDriveText)
    const centerForIcon = getCenterForScrewDriveIcon(withScrewDriveText)

    const icon: LayoutElement = {
        name: 'screwDriveIcon',
        state: 'OK',
        position: centerForIcon,
        element2D: element2DGenerator.createScrewDriveIcon(labelDefinition.screwDrive),
    }

    if (withScrewDriveText) {
        const textPosition: [number, number] = [-(LABEL_WIDTH / 2 - LABEL_WIDTH / 6), -LABEL_HEIGHT / 2 + screwDriveTextSize / 2.4]

        return [
            icon,
            {
                name: 'screwDriveText',
                state: 'OK',
                position: textPosition,
                element2D: element2DGenerator.createText(labelDefinition.screwDriveText, boldFont, screwDriveTextSize),
            }
        ]
    } else {
        return [icon]
    }
}

// helpers

// whether the text contains anything besides whitespace, invisible format characters like the zero width space and variation selectors
const hasVisibleText = (text: string | undefined): boolean => Boolean(text?.replace(/[\s\p{Cf}\p{Variation_Selector}]/gu, ''))

const getCenterForScrewTypeIcon = (withText: boolean): [number, number] => {
    const x = LABEL_WIDTH / 2 - LABEL_WIDTH / 3 + screwTypeIconAndMainTextXOffset
    if (withText) {
        const y = LABEL_HEIGHT / 2 - (LABEL_HEIGHT / 4 + 0.4)
        return [x, y]
    }
    else {
        return [x, 0]
    }
}

const getCenterForScrewDriveIcon = (withText: boolean): [number, number] => {
    const x = -(LABEL_WIDTH / 2 - LABEL_WIDTH / 6)
    if (withText) {
        const y = LABEL_HEIGHT / 2 - (0.4 + ICON_CIRCLE_RADIUS)
        return [x, y]
    }
    else {
        return [x, 0]
    }
}

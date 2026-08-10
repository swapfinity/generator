// label-gen.bench.ts
import { describe, bench, beforeAll } from 'vitest';
import { resolve } from 'path';
import opentype from 'opentype.js';
import { LabelGenerator } from './label-gen';
import type { Fonts } from './font-utils';
import type { LabelDefinition } from '$lib/input/schemas/general-schemas';
import { ScrewLabelSchema, type ScrewLabelDefinition } from '$lib/input/schemas/screw-schema';
import { CustomizableTextLabelSchema, type CustomizableTextLabel } from '$lib/input/schemas/customizable-text-schema';

let fonts: Fonts;


const screwLabel = (values: Partial<ScrewLabelDefinition> = {}): LabelDefinition =>
    ScrewLabelSchema.parse(values);

const textLabel = (values: Partial<CustomizableTextLabel> = {}): LabelDefinition =>
    CustomizableTextLabelSchema.parse(values);

// test data & config
const SCREW_ITERATIONS = 100;
const SCREW_LABELS: LabelDefinition[] = [
    screwLabel({ screwDrive: 'PH', screwType: 'FLAT_HEAD', screwMainText: 'M3x10', screwDriveText: 'PH2' }),
    screwLabel({ screwDrive: 'TORX', screwType: 'ROUND_HEAD', screwMainText: 'M5x20', screwDriveText: 'T25' }),
    screwLabel({ screwDrive: 'SLOT', screwType: 'FLAT_HEAD', screwMainText: 'M4x16', screwDriveText: '' }),
    screwLabel({ screwDrive: 'HEX_SOCKET', screwType: 'PAN_HEAD', screwMainText: 'M6x30', screwDriveText: 'H4' }),
    screwLabel({ screwDrive: 'PZ', screwType: 'ROUND_HEAD', screwMainText: 'M2x8', screwDriveText: 'PH1' }),
    screwLabel({ screwDrive: 'SQUARE', screwType: 'PAN_HEAD', screwMainText: 'M5x25', screwDriveText: '#2' }),
];

const SIMILAR_SCREW_LABELS: LabelDefinition[] = ['M3x10', 'M3x16', 'M3x20', 'M3x25', 'M3x30', 'M3x45'].map(
    (screwMainText) => screwLabel({ screwDrive: 'PH', screwType: 'FLAT_HEAD', screwMainText, screwDriveText: 'PH2' })
);

const CUSTOMIZABLE_TEXT_ITERATIONS = 100;
const CUSTOMIZABLE_TEXT_LABELS: LabelDefinition[] = [
    textLabel({ firstLine: 'Hello', secondLine: 'World' }),
    textLabel({ firstLine: 'Screws', firstLineFontWeight: 'extraBold' }),
    textLabel({ firstLine: 'M3x10', secondLine: 'Phillips', firstLineFontWeight: 'regular', firstLineAutoSize: false, firstLineFontSize: 7 }),
    textLabel({ firstLine: 'Storage', secondLine: 'Box A', secondLineFontWeight: 'regular' }),
    textLabel({ firstLine: 'FRAGILE', firstLineFontWeight: 'extraBold', firstLineAutoSize: false, firstLineFontSize: 8 }),
];

const ICON_TEXT_LABELS: LabelDefinition[] = [
    textLabel({ firstLine: 'M3x10', secondLine: 'Phillips', iconType: 'nut' }),
    textLabel({ firstLine: 'Storage', secondLine: 'Box A', iconType: 'washer', iconPlacement: 'right' }),
    textLabel({ firstLine: 'Washers', iconType: 'washer', iconSize: 11 }),
    textLabel({ firstLine: 'Nuts', iconType: 'nut', iconPlacement: 'right', iconSize: 5 }),
];

// benchmarks
beforeAll(async () => {
    const load = (name: string) => opentype.load(resolve('src/lib/assets', name));
    const [regular, bold, extraBold] = await Promise.all([
        load('Overpass-Regular.ttf'),
        load('Overpass-Bold.ttf'),
        load('Overpass-ExtraBold.ttf'),
    ]);
    fonts = { regular, bold, extraBold };
});

describe('SCREW label generation', () => {
    const genNoOpts = new LabelGenerator({ enable3DPartsCache: false, enableLazyLabelBase3D: false });
    const genPartsCache = new LabelGenerator({ enable3DPartsCache: true, enableLazyLabelBase3D: false });
    const genLazyBaseOnly = new LabelGenerator({ enable3DPartsCache: false, enableLazyLabelBase3D: true });
    const genAllOpts = new LabelGenerator();

    bench('no optimizations', () => { genNoOpts.generate(randomScrewLabel(), fonts) }, { iterations: SCREW_ITERATIONS });
    bench('parts cache only', () => { genPartsCache.generate(randomScrewLabel(), fonts) }, { iterations: SCREW_ITERATIONS });
    bench('cached base only', () => { genLazyBaseOnly.generate(randomScrewLabel(), fonts) }, { iterations: SCREW_ITERATIONS });
    bench('all optimizations', () => { genAllOpts.generate(randomScrewLabel(), fonts) }, { iterations: SCREW_ITERATIONS });
});

describe('SCREW similar labels (cache stress)', () => {
    const genNoCache = new LabelGenerator({ enable3DPartsCache: false, enableLazyLabelBase3D: false });
    const genPartsCache = new LabelGenerator({ enable3DPartsCache: true, enableLazyLabelBase3D: false });

    bench('no cache', () => { genNoCache.generate(randomSimilarScrewLabel(), fonts) }, { iterations: SCREW_ITERATIONS });
    bench('parts cache', () => { genPartsCache.generate(randomSimilarScrewLabel(), fonts) }, { iterations: SCREW_ITERATIONS });
});

describe('CUSTOMIZABLE_TEXT label generation', () => {
    const genNoOpts = new LabelGenerator({ enable3DPartsCache: false, enableLazyLabelBase3D: false });
    const genPartsCacheOnly = new LabelGenerator({ enable3DPartsCache: true, enableLazyLabelBase3D: false });
    const genLazyBaseOnly = new LabelGenerator({ enable3DPartsCache: false, enableLazyLabelBase3D: true });
    const genAllOpts = new LabelGenerator();

    bench('no optimizations', () => { genNoOpts.generate(randomTextLabel(), fonts) }, { iterations: CUSTOMIZABLE_TEXT_ITERATIONS });
    bench('parts cache only', () => { genPartsCacheOnly.generate(randomTextLabel(), fonts) }, { iterations: CUSTOMIZABLE_TEXT_ITERATIONS });
    bench('cached base only', () => { genLazyBaseOnly.generate(randomTextLabel(), fonts) }, { iterations: CUSTOMIZABLE_TEXT_ITERATIONS });
    bench('all optimizations', () => { genAllOpts.generate(randomTextLabel(), fonts) }, { iterations: CUSTOMIZABLE_TEXT_ITERATIONS });
});

describe('CUSTOMIZABLE_TEXT with icon', () => {
    const genNoOpts = new LabelGenerator({ enable3DPartsCache: false, enableLazyLabelBase3D: false });
    const genAllOpts = new LabelGenerator();

    bench('text only, no optimizations', () => { genNoOpts.generate(randomTextLabel(), fonts) }, { iterations: CUSTOMIZABLE_TEXT_ITERATIONS });
    bench('with icon, no optimizations', () => { genNoOpts.generate(randomIconTextLabel(), fonts) }, { iterations: CUSTOMIZABLE_TEXT_ITERATIONS });
    bench('with icon, all optimizations', () => { genAllOpts.generate(randomIconTextLabel(), fonts) }, { iterations: CUSTOMIZABLE_TEXT_ITERATIONS });
});

// helpers
const randomScrewLabel = () => SCREW_LABELS[Math.floor(Math.random() * SCREW_LABELS.length)];

const randomTextLabel = () => CUSTOMIZABLE_TEXT_LABELS[Math.floor(Math.random() * CUSTOMIZABLE_TEXT_LABELS.length)];

const randomSimilarScrewLabel = () => SIMILAR_SCREW_LABELS[Math.floor(Math.random() * SIMILAR_SCREW_LABELS.length)];

const randomIconTextLabel = () => ICON_TEXT_LABELS[Math.floor(Math.random() * ICON_TEXT_LABELS.length)];

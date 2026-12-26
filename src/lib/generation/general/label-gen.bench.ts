// label-gen.bench.ts
import { test, expect, beforeAll } from 'vitest';
import { readFile } from 'fs/promises';
import { resolve } from 'path';
import opentype from 'opentype.js';
import { LabelGenerator } from './label-gen';
import { serializeTo3mf } from '#lib/exporter/util/3mf-export-util.ts';
import type { Fonts } from './font-utils';
import type { LabelDefinition } from '#lib/input/schemas/general-schemas.ts';

let fonts: Fonts;

// test data & config
const SCREW_ITERATIONS = 100;
const EXPORT_ITERATIONS = 5;
const EXPORT_WARMUP_ITERATIONS = 1;
const SCREW_LABELS: LabelDefinition[] = [
	{
		type: 'SCREW',
		screwDrive: 'PH',
		screwType: 'FLAT_HEAD',
		screwMainText: 'M3x10',
		screwDriveText: 'PH2'
	},
	{
		type: 'SCREW',
		screwDrive: 'TORX',
		screwType: 'ROUND_HEAD',
		screwMainText: 'M5x20',
		screwDriveText: 'T25'
	},
	{
		type: 'SCREW',
		screwDrive: 'SLOT',
		screwType: 'FLAT_HEAD',
		screwMainText: 'M4x16',
		screwDriveText: ''
	},
	{
		type: 'SCREW',
		screwDrive: 'HEX_SOCKET',
		screwType: 'PAN_HEAD',
		screwMainText: 'M6x30',
		screwDriveText: 'H4'
	},
	{
		type: 'SCREW',
		screwDrive: 'PZ',
		screwType: 'ROUND_HEAD',
		screwMainText: 'M2x8',
		screwDriveText: 'PH1'
	},
	{
		type: 'SCREW',
		screwDrive: 'SQUARE',
		screwType: 'PAN_HEAD',
		screwMainText: 'M5x25',
		screwDriveText: '#2'
	}
];
const SIMILAR_SCREW_LABELS: LabelDefinition[] = [
	{
		type: 'SCREW',
		screwDrive: 'PH',
		screwType: 'FLAT_HEAD',
		screwMainText: 'M3x10',
		screwDriveText: 'PH2'
	},
	{
		type: 'SCREW',
		screwDrive: 'PH',
		screwType: 'FLAT_HEAD',
		screwMainText: 'M3x16',
		screwDriveText: 'PH2'
	},
	{
		type: 'SCREW',
		screwDrive: 'PH',
		screwType: 'FLAT_HEAD',
		screwMainText: 'M3x20',
		screwDriveText: 'PH2'
	},
	{
		type: 'SCREW',
		screwDrive: 'PH',
		screwType: 'FLAT_HEAD',
		screwMainText: 'M3x25',
		screwDriveText: 'PH2'
	},
	{
		type: 'SCREW',
		screwDrive: 'PH',
		screwType: 'FLAT_HEAD',
		screwMainText: 'M3x30',
		screwDriveText: 'PH2'
	},
	{
		type: 'SCREW',
		screwDrive: 'PH',
		screwType: 'FLAT_HEAD',
		screwMainText: 'M3x45',
		screwDriveText: 'PH2'
	}
];

const CUSTOMIZABLE_TEXT_ITERATIONS = 100;
const CUSTOMIZABLE_TEXT_LABELS: LabelDefinition[] = [
	{
		type: 'CUSTOMIZABLE_TEXT',
		firstLine: 'Hello',
		firstLineFontWeight: 'bold',
		firstLineAutoSize: true,
		firstLineFontSize: 6,
		firstLineXOffset: 0,
		firstLineYOffset: 0,
		secondLine: 'World',
		secondLineFontWeight: 'bold',
		secondLineAutoSize: true,
		secondLineFontSize: 6,
		secondLineXOffset: 0,
		secondLineYOffset: 0
	},
	{
		type: 'CUSTOMIZABLE_TEXT',
		firstLine: 'Screws',
		firstLineFontWeight: 'extraBold',
		firstLineAutoSize: true,
		firstLineFontSize: 6,
		firstLineXOffset: 0,
		firstLineYOffset: 0,
		secondLine: '',
		secondLineFontWeight: 'bold',
		secondLineAutoSize: true,
		secondLineFontSize: 6,
		secondLineXOffset: 0,
		secondLineYOffset: 0
	},
	{
		type: 'CUSTOMIZABLE_TEXT',
		firstLine: 'M3x10',
		firstLineFontWeight: 'regular',
		firstLineAutoSize: false,
		firstLineFontSize: 7,
		firstLineXOffset: 0,
		firstLineYOffset: 0,
		secondLine: 'Phillips',
		secondLineFontWeight: 'bold',
		secondLineAutoSize: true,
		secondLineFontSize: 6,
		secondLineXOffset: 0,
		secondLineYOffset: 0
	},
	{
		type: 'CUSTOMIZABLE_TEXT',
		firstLine: 'Storage',
		firstLineFontWeight: 'bold',
		firstLineAutoSize: true,
		firstLineFontSize: 6,
		firstLineXOffset: 0,
		firstLineYOffset: 0,
		secondLine: 'Box A',
		secondLineFontWeight: 'regular',
		secondLineAutoSize: true,
		secondLineFontSize: 6,
		secondLineXOffset: 0,
		secondLineYOffset: 0
	},
	{
		type: 'CUSTOMIZABLE_TEXT',
		firstLine: 'FRAGILE',
		firstLineFontWeight: 'extraBold',
		firstLineAutoSize: false,
		firstLineFontSize: 8,
		firstLineXOffset: 0,
		firstLineYOffset: 0,
		secondLine: '',
		secondLineFontWeight: 'bold',
		secondLineAutoSize: true,
		secondLineFontSize: 6,
		secondLineXOffset: 0,
		secondLineYOffset: 0
	}
];

// benchmarks
beforeAll(async () => {
	const load = async (name: string) => {
		const file = await readFile(resolve('src/lib/assets', name));
		return opentype.parse(new Uint8Array(file).buffer);
	};
	const [regular, bold, extraBold] = await Promise.all([
		load('Overpass-Regular.ttf'),
		load('Overpass-Bold.ttf'),
		load('Overpass-ExtraBold.ttf')
	]);
	fonts = { regular, bold, extraBold };
});

test('SCREW label generation', async ({ bench }) => {
	const genNoOpts = new LabelGenerator({
		enablePartsCache: false,
		enableLazyLabelBase3D: false,
		enableAdaptiveCurves: false
	});
	const genPartsCache = new LabelGenerator({
		enablePartsCache: true,
		enableLazyLabelBase3D: false,
		enableAdaptiveCurves: false
	});
	const genLazyBaseOnly = new LabelGenerator({
		enablePartsCache: false,
		enableLazyLabelBase3D: true,
		enableAdaptiveCurves: false
	});
	const genAdaptiveCurvesOnly = new LabelGenerator({
		enablePartsCache: false,
		enableLazyLabelBase3D: false,
		enableAdaptiveCurves: true
	});
	const genAllOpts = new LabelGenerator();

	const results = await bench.compare(
		bench('no optimizations', () => {
			genNoOpts.generate(randomScrewLabel(), fonts);
		}),
		bench('parts cache only', () => {
			genPartsCache.generate(randomScrewLabel(), fonts);
		}),
		bench('cached base only', () => {
			genLazyBaseOnly.generate(randomScrewLabel(), fonts);
		}),
		bench('adaptive curves only', () => {
			genAdaptiveCurvesOnly.generate(randomScrewLabel(), fonts);
		}),
		bench('all optimizations', () => {
			genAllOpts.generate(randomScrewLabel(), fonts);
		}),
		{ iterations: SCREW_ITERATIONS }
	);
	expect(results.get('all optimizations')).toBeFasterThan(results.get('no optimizations'));
});

test('SCREW similar labels (cache stress)', async ({ bench }) => {
	const genNoCache = new LabelGenerator({
		enablePartsCache: false,
		enableLazyLabelBase3D: false,
		enableAdaptiveCurves: false
	});
	const genPartsCache = new LabelGenerator({
		enablePartsCache: true,
		enableLazyLabelBase3D: false,
		enableAdaptiveCurves: false
	});

	const results = await bench.compare(
		bench('no cache', () => {
			genNoCache.generate(randomSimilarScrewLabel(), fonts);
		}),
		bench('parts cache', () => {
			genPartsCache.generate(randomSimilarScrewLabel(), fonts);
		}),
		{ iterations: SCREW_ITERATIONS }
	);
	expect(results.get('parts cache')).toBeFasterThan(results.get('no cache'));
});

test('CUSTOMIZABLE_TEXT label generation', async ({ bench }) => {
	const genNoOpts = new LabelGenerator({
		enablePartsCache: false,
		enableLazyLabelBase3D: false,
		enableAdaptiveCurves: false
	});
	const genPartsCacheOnly = new LabelGenerator({
		enablePartsCache: true,
		enableLazyLabelBase3D: false,
		enableAdaptiveCurves: false
	});
	const genLazyBaseOnly = new LabelGenerator({
		enablePartsCache: false,
		enableLazyLabelBase3D: true,
		enableAdaptiveCurves: false
	});
	const genAdaptiveCurvesOnly = new LabelGenerator({
		enablePartsCache: false,
		enableLazyLabelBase3D: false,
		enableAdaptiveCurves: true
	});
	const genAllOpts = new LabelGenerator();

	const results = await bench.compare(
		bench('no optimizations', () => {
			genNoOpts.generate(randomTextLabel(), fonts);
		}),
		bench('parts cache only', () => {
			genPartsCacheOnly.generate(randomTextLabel(), fonts);
		}),
		bench('cached base only', () => {
			genLazyBaseOnly.generate(randomTextLabel(), fonts);
		}),
		bench('adaptive curves only', () => {
			genAdaptiveCurvesOnly.generate(randomTextLabel(), fonts);
		}),
		bench('all optimizations', () => {
			genAllOpts.generate(randomTextLabel(), fonts);
		}),
		{ iterations: CUSTOMIZABLE_TEXT_ITERATIONS }
	);
	expect(results.get('all optimizations')).toBeFasterThan(results.get('no optimizations'));
});

test('SCREW label generation & 3MF export', async ({ bench }) => {
	const genFixedCurves = new LabelGenerator({
		enablePartsCache: false,
		enableLazyLabelBase3D: false,
		enableAdaptiveCurves: false
	});
	const genAdaptiveCurves = new LabelGenerator({
		enablePartsCache: false,
		enableLazyLabelBase3D: false,
		enableAdaptiveCurves: true
	});

	// every iteration exports the same labels, so that both are compared on equal work
	const exportAll = (generator: LabelGenerator) =>
		SCREW_LABELS.forEach((label) => serializeTo3mf(generator.generate(label, fonts).parts3D));

	const results = await bench.compare(
		bench('fixed curves', () => {
			exportAll(genFixedCurves);
		}),
		bench('adaptive curves', () => {
			exportAll(genAdaptiveCurves);
		}),
		{ iterations: EXPORT_ITERATIONS, warmupIterations: EXPORT_WARMUP_ITERATIONS, warmupTime: 0 }
	);
	expect(results.get('adaptive curves')).toBeFasterThan(results.get('fixed curves'));
}, 60_000);

// helpers
const randomScrewLabel = () => SCREW_LABELS[Math.floor(Math.random() * SCREW_LABELS.length)];

const randomTextLabel = () =>
	CUSTOMIZABLE_TEXT_LABELS[Math.floor(Math.random() * CUSTOMIZABLE_TEXT_LABELS.length)];

const randomSimilarScrewLabel = () =>
	SIMILAR_SCREW_LABELS[Math.floor(Math.random() * SIMILAR_SCREW_LABELS.length)];

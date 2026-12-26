import type { LabelDefinition } from '#lib/input/schemas/general-schemas.ts';
import type { GenerationResult } from '../types/generation-result';
import type { Fonts } from './font-utils';
import { createLabelLayout, type LabelLayout } from './label-layout-gen';
import {
	LabelElement2DGenerator,
	type LabelElement2DGeneratorConfig
} from './label-element-2d-gen';
import { LabelPart3DGenerator, type LabelPart3DGeneratorConfig } from './label-part-3d-gen';

export type LabelGeneratorConfig = LabelElement2DGeneratorConfig & LabelPart3DGeneratorConfig;

const DEFAULT_LABEL_GEN_CONFIG: LabelGeneratorConfig = {
	enablePartsCache: true,
	enableLazyLabelBase3D: true,
	enableAdaptiveCurves: true
};

export class LabelGenerator {
	private element2DGenerator: LabelElement2DGenerator;
	private part3DGenerator: LabelPart3DGenerator;

	constructor(config: LabelGeneratorConfig = DEFAULT_LABEL_GEN_CONFIG) {
		this.element2DGenerator = new LabelElement2DGenerator(config);
		this.part3DGenerator = new LabelPart3DGenerator(config);
	}

	/**
	 * Generates a complete label based on the given label definition & fonts.
	 */
	generate(labelDefinition: LabelDefinition, fonts: Fonts): GenerationResult {
		const startTime = performance.now();

		const { elements, notifications } = this.generateLayout(labelDefinition, fonts);
		const parts3D = this.part3DGenerator.generate(elements);

		const timeSpent = performance.now() - startTime;
		return { elements2D: elements, parts3D, notifications, timeSpent };
	}

	/**
	 * Generates only the layout of the label.
	 */
	generateLayout(labelDefinition: LabelDefinition, fonts: Fonts): LabelLayout {
		return createLabelLayout(labelDefinition, fonts, this.element2DGenerator);
	}
}

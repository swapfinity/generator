import * as jscad from '@jscad/modeling';
import type { Geom2, Geom3 } from '@jscad/modeling/src/geometries/types';
import { Cached } from '#lib/shared/utils/cached.ts';
import { LRUCache } from '#lib/shared/utils/lru-cache.ts';
import type { LabelElement2D, LabelPart3D, LayoutElement } from '../types/label-part';
import { LABEL_WIDTH, LABEL_HEIGHT } from './label-dimensions';
const { booleans, colors, extrusions, primitives, transforms } = jscad;

const rounding = 1;
const tab_rounding_offset = 0.192;
const tab_diameter = 5.40;
const tab_radius = tab_diameter / 2;
const segments = 32;
const label_thickness = 0.6;

const LABEL_CONTENT_TICKNESS = 0.4;

export type LabelPart3DGeneratorConfig = {
    enablePartsCache: boolean;
    enableLazyLabelBase3D: boolean;
}

export class LabelPart3DGenerator {
    private labelBase3D: Cached<Geom3>;
    private extrudedElements = new LRUCache<string, Geom3>(100);

    constructor(private config: LabelPart3DGeneratorConfig) {
        this.labelBase3D = new Cached(() => createLabelBase3D(), config.enableLazyLabelBase3D);
    }

    /**
     * Creates the label base and extrudes the elements of the layout on top of it.
     * @param layoutElements
     */
    generate(layoutElements: LayoutElement[]): LabelPart3D[] {
        return [
            { name: 'base', geometry: this.labelBase3D.get(), state: 'OK' },
            ...layoutElements.map((element) => this.createPart3D(element)),
        ];
    }

    private createPart3D({ element2D, name, state, position: [x, y] }: LayoutElement): LabelPart3D {
        return { name, geometry: transforms.translate([x, y, 0], this.getCachedOrExtrude(element2D)), state };
    }

    private getCachedOrExtrude({ id, shape }: LabelElement2D): Geom3 {
        const create = () => this.extrudeLabelContent(shape);
        return this.config.enablePartsCache ? this.extrudedElements.getOrCreate(id, create) : create();
    }

    private extrudeLabelContent(geom: Geom2): Geom3 {
        return transforms.translateZ(label_thickness,
            colors.colorize([0, 0, 0],
                extrusions.extrudeLinear({ height: LABEL_CONTENT_TICKNESS }, geom)));
    }
}

// helpers
const createLabelBase3D = (): Geom3 => {
    const leftTab = primitives.circle({ radius: tab_radius, center: [-LABEL_WIDTH / 2, 0], segments });
    const rightTab = primitives.circle({ radius: tab_radius, center: [LABEL_WIDTH / 2, 0], segments });

    const labelBody = primitives.roundedRectangle({ size: [LABEL_WIDTH, LABEL_HEIGHT], roundRadius: rounding, segments: segments });

    // create inner corner fillets
    const topRightFillet = booleans.subtract(
        primitives.square({ size: rounding, center: [LABEL_WIDTH / 2 + rounding / 2 - 0.001, tab_radius + rounding / 2 - tab_rounding_offset] }),
        primitives.circle({ radius: rounding, center: [LABEL_WIDTH / 2 + rounding - 0.001, tab_radius + rounding - tab_rounding_offset] })
    );
    const topLeftFillet = transforms.mirrorX(topRightFillet);
    const innerCornerFillets = [
        topRightFillet,
        topLeftFillet,
        transforms.mirrorY(topRightFillet),
        transforms.mirrorY(topLeftFillet)
    ];

    const labelBase2D = booleans.union(leftTab, rightTab, labelBody, ...innerCornerFillets);
    const labelBase3D = colors.colorize([1, 1, 1], extrusions.extrudeLinear({ height: label_thickness }, labelBase2D));

    return labelBase3D;
}

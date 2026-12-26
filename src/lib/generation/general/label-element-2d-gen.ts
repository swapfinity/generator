import type opentype from 'opentype.js';
import type { Geom2 } from '@jscad/modeling/src/geometries/types';
import type { ScrewDrive, ScrewType } from '#lib/input/schemas/screw-schema.ts';
import { LRUCache } from '#lib/shared/utils/lru-cache.ts';
import type { LabelElement2D } from '../types/label-part';
import { getScrewDriveIcon } from '../screws/screw-drive-icon-gen';
import { getScrewTypeIcon } from '../screws/screw-type-icon-gen';
import { createText, createTextCacheKey } from './font-utils';

export type LabelElement2DGeneratorConfig = {
    enablePartsCache: boolean;
    enableAdaptiveCurves: boolean;
}

/**
 * Creates single texts and icons in 2D, centered to the origin.
 */
export class LabelElement2DGenerator {
    private cache = new LRUCache<string, LabelElement2D>(100);

    constructor(private config: LabelElement2DGeneratorConfig) { }

    createText(text: string, font: opentype.Font, size: number): LabelElement2D {
        return this.getCachedOrCreate(
            `text|${createTextCacheKey(text, font, size)}`,
            () => createText(text, font, size, this.config.enableAdaptiveCurves)
        );
    }

    createScrewDriveIcon(screwDrive: ScrewDrive): LabelElement2D {
        return this.getCachedOrCreate(`screwDrive|${screwDrive}`, () => getScrewDriveIcon(screwDrive));
    }

    createScrewTypeIcon(screwType: ScrewType): LabelElement2D {
        return this.getCachedOrCreate(`screwType|${screwType}`, () => getScrewTypeIcon(screwType));
    }

    private getCachedOrCreate(id: string, createShape: () => Geom2): LabelElement2D {
        const create = () => ({ id, shape: createShape() });
        return this.config.enablePartsCache ? this.cache.getOrCreate(id, create) : create();
    }
}

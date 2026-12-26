import { LABEL_WIDTH, LABEL_HEIGHT } from '#lib/generation/general/label-dimensions.ts';
import type { LabelPart3D, LayoutElement } from '#lib/generation/types/label-part.ts';
import { serializeTo3mf, THREE_MF_MIME_TYPE } from './3mf-export-util';
import { serializeToStlBinary, STL_MIME_TYPE } from './stl-export-util';
import { PNG_MIME_TYPE, serializeToPng } from './png-export-util';

export type ExportFormat = '3mf' | 'stl' | 'png';

type ExportFormatEntry = {
    displayName: string;
    mimeType: string;
    /** whether the file is already compressed */
    compressed: boolean;
} & (
    | { source: '2D'; serialize: (elements: LayoutElement[]) => Promise<Uint8Array> }
    | { source: '3D'; serialize: (parts: LabelPart3D[], name: string) => Uint8Array }
);

export const EXPORT_FORMATS: Record<ExportFormat, ExportFormatEntry> = {
    '3mf': {
        displayName: '3MF',
        mimeType: THREE_MF_MIME_TYPE,
        compressed: true,
        source: '3D',
        serialize: (parts, name) => serializeTo3mf(parts, name)
    },
    stl: {
        displayName: 'STL',
        mimeType: STL_MIME_TYPE,
        compressed: false,
        source: '3D',
        serialize: (parts) => serializeToStlBinary(parts.map(({ geometry }) => geometry))
    },
    png: {
        displayName: 'PNG',
        mimeType: PNG_MIME_TYPE,
        compressed: true,
        source: '2D',
        serialize: (elements) => serializeToPng(
            elements.map(({ element2D, position }) => ({ shape: element2D.shape, position })),
            { width: LABEL_WIDTH, height: LABEL_HEIGHT }
        )
    }
};

export const DEFAULT_EXPORT_FORMAT: ExportFormat = '3mf';

export const isExportFormat = (value: string | null): value is ExportFormat =>
    value !== null && Object.hasOwn(EXPORT_FORMATS, value);

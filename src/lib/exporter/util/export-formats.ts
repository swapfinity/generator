import { serializeTo3mf, THREE_MF_MIME_TYPE, type ThreeMfPart } from './3mf-export-util';
import { serializeToStlBinary, STL_MIME_TYPE } from './stl-export-util';

export type ExportFormat = '3mf' | 'stl';

type ExportFormatEntry = {
    displayName: string;
    mimeType: string;
    serialize: (parts: ThreeMfPart[], name: string) => Uint8Array;
};

export const EXPORT_FORMATS: Record<ExportFormat, ExportFormatEntry> = {
    '3mf': {
        displayName: '3MF',
        mimeType: THREE_MF_MIME_TYPE,
        serialize: serializeTo3mf
    },
    stl: {
        displayName: 'STL',
        mimeType: STL_MIME_TYPE,
        serialize: (parts) => serializeToStlBinary(parts.map(({ geometry }) => geometry))
    }
};

export const DEFAULT_EXPORT_FORMAT: ExportFormat = '3mf';

export const isExportFormat = (value: string | null): value is ExportFormat =>
    value !== null && Object.hasOwn(EXPORT_FORMATS, value);

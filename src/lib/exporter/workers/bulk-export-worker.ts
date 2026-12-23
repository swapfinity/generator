import { zipSync } from 'fflate';
import { EXPORT_FORMATS, type ExportFormat } from '#lib/exporter/util/export-formats.ts';
import { loadAllFonts } from '#lib/generation/general/font-utils.ts';
import { globalGenerator } from '#lib/generation/util/global-generator-util.ts';
import type { LabelEntry } from '#lib/input/package/package.svelte.ts';

export type BulkExportRequest = { entries: LabelEntry[]; format: ExportFormat };
export type BulkExportResponse = { zip: Uint8Array } | { error: string };

self.onmessage = async ({ data: { entries, format } }: MessageEvent<BulkExportRequest>) => {
    try {
        const fonts = await loadAllFonts();
        const files: Record<string, Uint8Array> = {};

        for (const { label, filename } of entries) {
            const { parts } = globalGenerator.generate(label, fonts);
            files[`${filename}.${format}`] = EXPORT_FORMATS[format].serialize(parts, filename);
        }

        // 3mf files are already compressed
        const zip = zipSync(files, { level: format === '3mf' ? 0 : 6 });
        self.postMessage({ zip } satisfies BulkExportResponse, { transfer: [zip.buffer as ArrayBuffer] });
    } catch (err) {
        self.postMessage({ error: String(err) } satisfies BulkExportResponse);
    }
};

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
		const exportFormat = EXPORT_FORMATS[format];
		const files: Record<string, Uint8Array> = {};

		for (const { label, filename } of entries) {
			files[`${filename}.${format}`] =
				exportFormat.source === '2D'
					? await exportFormat.serialize(globalGenerator.generateLayout(label, fonts).elements)
					: exportFormat.serialize(globalGenerator.generate(label, fonts).parts3D, filename);
		}

		const zip = zipSync(files, { level: exportFormat.compressed ? 0 : 6 });
		self.postMessage({ zip } satisfies BulkExportResponse, {
			transfer: [zip.buffer as ArrayBuffer]
		});
	} catch (err) {
		self.postMessage({ error: String(err) } satisfies BulkExportResponse);
	}
};

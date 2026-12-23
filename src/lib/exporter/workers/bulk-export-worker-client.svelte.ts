import type { ExportFormat } from '#lib/exporter/util/export-formats.ts';
import type { LabelEntry } from '#lib/input/package/package.svelte.ts';
import BulkExportWorker from './bulk-export-worker?worker';
import type { BulkExportRequest, BulkExportResponse } from './bulk-export-worker';

/**
 * Exports all entries into a single zip file. Every call uses its own worker, which is terminated
 * once it is done.
 */
export const runBulkExport = (entries: LabelEntry[], format: ExportFormat): Promise<Uint8Array> =>
    new Promise((resolve, reject) => {
        const worker = new BulkExportWorker();

        worker.onmessage = ({ data }: MessageEvent<BulkExportResponse>) => {
            worker.terminate();
            if ('error' in data) {
                reject(new Error(data.error));
            } else {
                resolve(data.zip);
            }
        };

        worker.onerror = (err) => {
            worker.terminate();
            reject(new Error(err.message));
        };

        worker.postMessage({ entries: $state.snapshot(entries), format } satisfies BulkExportRequest);
    });

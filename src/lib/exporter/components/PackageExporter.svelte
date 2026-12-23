<script lang="ts">
	import { Download } from 'lucide-svelte';

	import { downloadBinaryAsFile, ZIP_MIME_TYPE } from '../util/download-util';
	import {
		DEFAULT_EXPORT_FORMAT,
		EXPORT_FORMATS,
		isExportFormat,
		type ExportFormat
	} from '../util/export-formats';
	import { packageStore } from '#lib/input/package/package.svelte.ts';
	import { runBulkExport } from '../workers/bulk-export-worker-client.svelte';
	import SplitButton from './SplitButton.svelte';

	const LOCAL_STORAGE_FORMAT_KEY = 'swapfinity-label-generator:package-export-format';

	const options = (Object.keys(EXPORT_FORMATS) as ExportFormat[]).map((value) => ({
		value,
		label: `Download all as ZIP (${EXPORT_FORMATS[value].displayName})`
	}));

	const storedFormat = localStorage.getItem(LOCAL_STORAGE_FORMAT_KEY);
	let format = $state(isExportFormat(storedFormat) ? storedFormat : DEFAULT_EXPORT_FORMAT);
	let loading = $state(false);

	const selectFormat = (value: ExportFormat) => {
		format = value;
		localStorage.setItem(LOCAL_STORAGE_FORMAT_KEY, value);
	};

	const handleButtonClick = async () => {
		if (loading) {
			return;
		}
		loading = true;
		try {
			const fileName = `labels-${format}.zip`;
			const zip = await runBulkExport(packageStore.entries, format);
			downloadBinaryAsFile(zip, fileName, ZIP_MIME_TYPE);
		} finally {
			loading = false;
		}
	};
</script>

{#snippet icon()}<Download />{/snippet}
{#snippet exporting()}<span aria-busy="true">Loading…</span>{/snippet}

<SplitButton
	{options}
	selected={format}
	onSelect={selectFormat}
	onClick={handleButtonClick}
	menuLabel="Choose file format"
	disabled={loading || packageStore.isEmpty}
	{icon}
	contentOverride={loading ? exporting : undefined}
/>

<script lang="ts">
	import { Download } from 'lucide-svelte';

	import type { GenerationResult } from '#lib/generation/types/generation-result.ts';
	import { downloadBinaryAsFile } from '../util/download-util';
	import {
		DEFAULT_EXPORT_FORMAT,
		EXPORT_FORMATS,
		isExportFormat,
		type ExportFormat
	} from '../util/export-formats';
	import SplitButton from './SplitButton.svelte';

	const LOCAL_STORAGE_FORMAT_KEY = 'swapfinity-label-generator:label-export-format';

	interface ModelExporterProps {
		generationResult: GenerationResult | null;
		fileName: string;
	}
	let { generationResult, fileName }: ModelExporterProps = $props();

	const options = (Object.keys(EXPORT_FORMATS) as ExportFormat[]).map((value) => ({
		value,
		label: `Download ${EXPORT_FORMATS[value].displayName}`
	}));

	const storedFormat = localStorage.getItem(LOCAL_STORAGE_FORMAT_KEY);
	let format = $state(isExportFormat(storedFormat) ? storedFormat : DEFAULT_EXPORT_FORMAT);

	const selectFormat = (value: ExportFormat) => {
		format = value;
		localStorage.setItem(LOCAL_STORAGE_FORMAT_KEY, value);
	};

	const download = () => {
		if (!generationResult?.parts) {
			return;
		}

		const { serialize, mimeType } = EXPORT_FORMATS[format];
		const data = serialize(generationResult.parts, fileName);
		downloadBinaryAsFile(data, `${fileName}.${format}`, mimeType);
	};
</script>

{#snippet icon()}<Download />{/snippet}
{#snippet generating()}<span aria-busy="true"></span>{/snippet}

<SplitButton
	{options}
	selected={format}
	onSelect={selectFormat}
	onClick={download}
	menuLabel="Choose file format"
	disabled={!generationResult?.parts}
	{icon}
	contentOverride={generationResult?.parts ? undefined : generating}
/>

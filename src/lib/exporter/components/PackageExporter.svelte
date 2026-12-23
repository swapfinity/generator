<script lang="ts">
	import { Download } from 'lucide-svelte';

	import { downloadBinaryAsFile, ZIP_MIME_TYPE } from '../util/download-util';
	import { DEFAULT_EXPORT_FORMAT, EXPORT_FORMATS, isExportFormat } from '../util/export-formats';
	import { packageStore } from '#lib/input/package/package.svelte.ts';
	import { runBulkExport } from '../workers/bulk-export-worker-client.svelte';

	const FORMAT_KEY = 'swapfinity-label-generator:package-export-format';

	const storedFormat = localStorage.getItem(FORMAT_KEY);
	let format = $state(isExportFormat(storedFormat) ? storedFormat : DEFAULT_EXPORT_FORMAT);
	let loading = $state(false);

	const saveFormat = () => localStorage.setItem(FORMAT_KEY, format);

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

<div role="group">
	<button onclick={handleButtonClick} disabled={loading || packageStore.isEmpty}>
		{#if loading}
			<span aria-busy="true">Loading…</span>
		{:else}
			<Download /> Download all as ZIP
		{/if}
	</button>
	<select
		bind:value={format}
		onchange={saveFormat}
		disabled={loading || packageStore.isEmpty}
		aria-label="File format"
	>
		{#each Object.entries(EXPORT_FORMATS) as [key, { displayName }] (key)}
			<option value={key}>{displayName}</option>
		{/each}
	</select>
</div>

<style lang="scss">
	[role='group'] {
		margin-bottom: 0;
	}

	select {
		flex: 0 0 auto;
		width: auto;
		border-color: var(--pico-primary-background);
	}
</style>

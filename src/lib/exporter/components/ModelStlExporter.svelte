<script lang="ts">
	import { Download } from 'lucide-svelte';

	import type { GenerationResult } from '#lib/generation/types/generation-result.ts';
	import { downloadBinaryAsFile } from '../util/download-util';
	import { serializeToStlBinary, STL_MIME_TYPE } from '../util/stl-export-util';

	interface ModelStlExporterProps {
		generationResult: GenerationResult | null;
		fileName: string;
	}
	let { generationResult, fileName = 'model' }: ModelStlExporterProps = $props();
	const fullFileName = $derived(`${fileName}.stl`);

	const handleButtonClick = () => {
		if (!generationResult?.parts) {
			return;
		}

		const serializedGeometry = serializeToStlBinary(
			generationResult.parts.map(({ geometry }) => geometry)
		);
		downloadBinaryAsFile(serializedGeometry, fullFileName, STL_MIME_TYPE);
	};
</script>

<button onclick={handleButtonClick} disabled={!generationResult?.parts} class="download-button">
	{#if generationResult?.parts}
		<Download /> Download as STL
	{:else}
		<span aria-busy="true"></span>
	{/if}
</button>

<style lang="scss">
	.download-button {
		width: 100%;
	}
</style>

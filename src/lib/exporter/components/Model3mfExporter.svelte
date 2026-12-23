<script lang="ts">
	import { Download } from 'lucide-svelte';

	import type { GenerationResult } from '#lib/generation/types/generation-result.ts';
	import { downloadBinaryAsFile } from '../util/download-util';
	import { serializeTo3mf, THREE_MF_MIME_TYPE } from '../util/3mf-export-util';

	interface Model3mfExporterProps {
		generationResult: GenerationResult | null;
		fileName: string;
	}
	let { generationResult, fileName = 'model' }: Model3mfExporterProps = $props();
	const fullFileName = $derived(`${fileName}.3mf`);

	const handleButtonClick = () => {
		if (!generationResult?.parts) {
			return;
		}

		const serializedGeometry = serializeTo3mf(generationResult.parts, fileName);
		downloadBinaryAsFile(serializedGeometry, fullFileName, THREE_MF_MIME_TYPE);
	};
</script>

<button onclick={handleButtonClick} disabled={!generationResult?.parts} class="download-button">
	{#if generationResult?.parts}
		<Download /> Download as 3MF
	{:else}
		<span aria-busy="true"></span>
	{/if}
</button>

<style lang="scss">
	.download-button {
		width: 100%;
	}
</style>

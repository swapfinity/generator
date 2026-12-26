<script lang="ts">
	import { ExternalLink, TriangleAlert } from 'lucide-svelte';

	import type { GenerationResult } from '#lib/generation/types/generation-result.ts';
	import { serializeTo3mf, THREE_MF_MIME_TYPE } from '../util/3mf-export-util';
	import {
		DEFAULT_SLICER,
		getAvailableSlicers,
		isSlicer,
		SLICERS,
		type Slicer
	} from '../util/slicers';
	import SplitButton from './SplitButton.svelte';

	const LOCAL_STORAGE_SLICER_KEY = 'swapfinity-label-generator:label-slicer';

	interface OpenInSlicerButtonProps {
		generationResult: GenerationResult | null;
		fileName: string;
	}
	let { generationResult, fileName }: OpenInSlicerButtonProps = $props();

	const availableSlicers = getAvailableSlicers();
	const options = availableSlicers.map((value) => ({
		value,
		label: `Open in ${SLICERS[value].displayName}`
	}));

	const storedSlicer = localStorage.getItem(LOCAL_STORAGE_SLICER_KEY);
	let slicer = $state(
		isSlicer(storedSlicer) && availableSlicers.includes(storedSlicer)
			? storedSlicer
			: DEFAULT_SLICER
	);
	let loading = $state(false);
	let failed = $state(false);

	const selectSlicer = (value: Slicer) => {
		slicer = value;
		failed = false;
		localStorage.setItem(LOCAL_STORAGE_SLICER_KEY, value);
	};

	const openInSlicer = async () => {
		if (loading || !generationResult?.parts3D) {
			return;
		}

		loading = true;
		failed = false;
		try {
			const data = serializeTo3mf(generationResult.parts3D, fileName);
			const file = new File([data as Uint8Array<ArrayBuffer>], `${fileName}.3mf`, {
				type: THREE_MF_MIME_TYPE
			});
			await SLICERS[slicer].open(file);
		} catch (err) {
			console.error(err);
			failed = true;
		} finally {
			loading = false;
		}
	};
</script>

{#snippet icon()}<ExternalLink />{/snippet}
{#snippet status()}
	{#if !generationResult?.parts3D}
		<span aria-busy="true"></span>
	{:else if loading}
		<span aria-busy="true">Uploading…</span>
	{:else}
		<TriangleAlert /> Failed, try again
	{/if}
{/snippet}

<SplitButton
	{options}
	selected={slicer}
	onSelect={selectSlicer}
	onClick={openInSlicer}
	menuLabel="Choose slicer"
	disabled={loading || !generationResult?.parts3D}
	{icon}
	contentOverride={!generationResult?.parts3D || loading || failed ? status : undefined}
/>

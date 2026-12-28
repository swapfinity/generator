<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ModelExporter from '#lib/exporter/components/ModelExporter.svelte';
	import OpenInSlicerButton from '#lib/exporter/components/OpenInSlicerButton.svelte';
	import { globalGenerator } from '#lib/generation/util/global-generator-util.ts';
	import AddToPackageButton from '#lib/input/package/components/AddToPackageButton.svelte';
	import SchemaBasedUserInput from '#lib/input/SchemaBasedUserInput.svelte';
	import { createDefaultLabel, type LabelDefinition } from '#lib/input/schemas/general-schemas.ts';
	import { getFonts, loadFonts } from '#lib/shared/font-store.svelte.ts';
	import { decodeLabel, encodeLabel, USER_INPUT_PARAM_NAME } from '#lib/shared/utils/url-util.ts';
	import ModelViewer from '#lib/viewer/ModelViewer.svelte';
	import { onMount } from 'svelte';

	let loading = $state<boolean>(true);

	const userInput: LabelDefinition = $derived(
		decodeLabel(page.url.searchParams.get(USER_INPUT_PARAM_NAME)) ?? createDefaultLabel()
	);

	onMount(async () => {
		await loadFonts();
		loading = false;
	});

	const generationResult = $derived.by(() => {
		const fonts = getFonts();
		if (!fonts) {
			return null;
		}

		return globalGenerator.generate(userInput, fonts);
	});

	const handleFormChange = (updatedUserInput: LabelDefinition) => {
		goto(`?${USER_INPUT_PARAM_NAME}=${encodeLabel(updatedUserInput)}`, {
			replace: true,
			reset: false
		});
	};
</script>

<div class="layout">
	<div class="sidebar">
		<div>
			<div class="description">
				<h1>Custom Labels</h1>
				Create any custom label you need.
			</div>
			<SchemaBasedUserInput value={userInput} onChange={handleFormChange} {generationResult} />
		</div>
		<div class="action-container">
			<ModelExporter {generationResult} fileName="label" />
			<OpenInSlicerButton {generationResult} fileName="label" />
			<div class="add-to-package-button-container">
				<AddToPackageButton labelDefinition={userInput} />
			</div>
		</div>
	</div>
	<div class="viewer">
		{#if loading}
			<span aria-busy="true">Loading…</span>
		{:else if generationResult}
			<ModelViewer {generationResult} />
		{/if}
	</div>
</div>

<style lang="scss">
	.layout {
		display: flex;
		height: 100%;
	}

	.sidebar {
		flex: 1 1 768px;
		padding: var(--pico-spacing) 0;
		margin-right: var(--pico-spacing);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		overflow-y: auto;
	}

	.viewer {
		flex: 1 1 400px;
		height: 100%;
		padding: var(--pico-spacing) 0;
	}

	@media (max-width: 1024px) {
		.layout {
			flex-direction: column;
			height: auto;
		}
		.viewer {
			order: 1;
			height: 250px;
			flex: none;
			position: sticky;
			top: 0;
			z-index: 1;
			background: var(--pico-background-color);
		}
		.sidebar {
			order: 2;
			margin-right: 0;
			overflow-y: visible;
		}
	}

	.description {
		padding-bottom: calc(var(--pico-spacing) * 3);
	}

	.action-container {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--pico-spacing);

		@media (max-width: 576px) {
			grid-template-columns: 1fr;
		}
	}

	.add-to-package-button-container {
		grid-column: 1 / -1;
	}
</style>

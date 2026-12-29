<script lang="ts">
	import { untrack } from 'svelte';
	import { LABEL_HEIGHT, LABEL_WIDTH } from '#lib/generation/general/label-dimensions.ts';
	import type { LabelDefinition } from '#lib/input/schemas/general-schemas.ts';
	import type { VisibilityObserver } from '#lib/shared/utils/visibility-observer.ts';
	import { getLabelThumbnail } from '../label-thumbnails';

	// props
	interface Props {
		label: LabelDefinition;
		name: string;
		/** draws the thumbnail once the frame comes into view, nothing is drawn while it is null */
		visibilityObserver: VisibilityObserver | null;
	}
	let { label, name, visibilityObserver }: Props = $props();

	let frame: HTMLElement;
	let src = $state<string | null>(null);

	const labelKey = $derived(JSON.stringify(label));

	$effect(() => {
		if (!visibilityObserver) {
			return;
		}
		const currentKey = labelKey;
		const currentLabel = untrack(() => label);
		src = null;

		return visibilityObserver.observe(frame, () => {
			getLabelThumbnail(currentLabel)
				.then((url) => {
					if (labelKey === currentKey) {
						src = url;
					}
				})
				.catch(() => undefined);
		});
	});
</script>

<div
	class="label-thumbnail"
	style:aspect-ratio="{LABEL_WIDTH} / {LABEL_HEIGHT}"
	bind:this={frame}
	title={name}
>
	{#if src}
		<img {src} alt={name} />
	{/if}
</div>

<style lang="scss">
	.label-thumbnail {
		width: min(100%, 10rem);
		margin-inline: auto;
		border: var(--pico-border-width) solid var(--pico-muted-border-color);
		border-radius: var(--pico-border-radius);
		background: white;
		overflow: hidden;

		img {
			display: block;
			width: 100%;
			height: 100%;
		}
	}
</style>

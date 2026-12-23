<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { LabelDefinition } from '#lib/input/schemas/general-schemas.ts';
	import { FileBox } from 'lucide-svelte';
	import { USER_INPUT_PARAM_NAME } from '../utils/url-util';
	import { hover } from '../has-hover.svelte';

	// props
	interface Props {
		label: LabelDefinition;
		baseEditorPath?: string;
		action?: () => void;
	}
	let { label, baseEditorPath = resolve('/'), action }: Props = $props();

	const openInEditor = (labelDefinition: LabelDefinition) => {
		const encoded = btoa(JSON.stringify(labelDefinition));
		action?.();
		goto(`${baseEditorPath}?${USER_INPUT_PARAM_NAME}=${encoded}`, {
			replace: true,
			reset: false
		});
	};
</script>

<button
	class="icon-button"
	onclick={() => openInEditor(label)}
	data-tooltip={hover.present ? 'Open in Editor' : undefined}
>
	<FileBox />
</button>

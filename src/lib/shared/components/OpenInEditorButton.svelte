<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { LabelDefinition } from '#lib/input/schemas/general-schemas.ts';
	import { FileBox } from 'lucide-svelte';
	import { encodeLabel, USER_INPUT_PARAM_NAME } from '../utils/url-util';
	import { tooltip } from '../tooltip.svelte';

	// props
	interface Props {
		label: LabelDefinition;
		baseEditorPath?: string;
		action?: () => void;
	}
	let { label, baseEditorPath = resolve('/'), action }: Props = $props();

	const openInEditor = (labelDefinition: LabelDefinition) => {
		action?.();
		goto(`${baseEditorPath}?${USER_INPUT_PARAM_NAME}=${encodeLabel(labelDefinition)}`, {
			replace: true,
			reset: false
		});
	};
</script>

<button
	class="icon-button"
	onclick={() => openInEditor(label)}
	{@attach tooltip(() => ({ text: 'Open in Editor' }))}
>
	<FileBox />
</button>

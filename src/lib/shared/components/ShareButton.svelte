<script lang="ts">
	import { Link, Check } from 'lucide-svelte';
	import { tooltip } from '../tooltip.svelte';

	let copied = $state(false);
	let button = $state<HTMLButtonElement | null>(null);

	const share = () => {
		if (copied) {
			return;
		}

		navigator.clipboard.writeText(window.location.href);
		copied = true;
		setTimeout(() => {
			copied = false;
			button?.blur();
		}, 2000);
	};
</script>

<button
	class="icon-button"
	onclick={share}
	{@attach tooltip(() => ({ text: copied ? 'Copied!' : 'Copy shareable link', open: copied }))}
	bind:this={button}
>
	<span class={{ copied }}>
		{#if copied}
			<Check />
		{:else}
			<Link />
		{/if}
	</span>
</button>

<style>
	span {
		display: flex;
		transition:
			transform 0.3s ease,
			opacity 0.3s ease;
	}

	span.copied {
		animation: flip 0.3s ease;
	}

	@keyframes flip {
		0% {
			transform: rotate(0deg);
		}
		50% {
			transform: rotate(90deg);
			opacity: 0;
		}
		100% {
			transform: rotate(0deg);
			opacity: 1;
		}
	}
</style>

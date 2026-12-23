<script lang="ts" generics="T extends string">
	import { ChevronDown } from 'lucide-svelte';
	import type { Snippet } from 'svelte';

	interface SplitButtonProps {
		options: { value: T; label: string }[];
		selected: T;
		onSelect: (value: T) => void;
		/** Runs the selected option. */
		onClick: () => void;
		/** Accessible name of the button that opens the menu. */
		menuLabel: string;
		disabled?: boolean;
		icon: Snippet;
		/** Shown instead of the icon and label, e.g. while loading. */
		contentOverride?: Snippet;
	}
	let {
		options,
		selected,
		onSelect,
		onClick,
		menuLabel,
		disabled = false,
		icon,
		contentOverride
	}: SplitButtonProps = $props();

	const id = $props.id();
	const menuId = `${id}-menu`;
	const anchorName = `--${id}-anchor`;

	let menu = $state<HTMLElement | null>(null);
	let isOpen = $state(false);

	const selectedLabel = $derived(options.find(({ value }) => value === selected)?.label);

	const selectAndRun = (value: T) => {
		menu?.hidePopover();
		onSelect(value);
		onClick();
	};

	const getMenuItems = () => Array.from(menu?.querySelectorAll('button') ?? []);

	const handleToggle = ({ newState }: ToggleEvent) => {
		isOpen = newState === 'open';
		if (isOpen) {
			getMenuItems()[0]?.focus();
		}
	};

	const handleMenuButtonKeydown = (event: KeyboardEvent) => {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			menu?.showPopover();
		}
	};

	const handleMenuKeydown = (event: KeyboardEvent) => {
		if (event.key === 'Tab') {
			// moves the focus back to the menu button, from where tab continues
			menu?.hidePopover();
			return;
		}

		const items = getMenuItems();
		const index = items.findIndex((item) => item === document.activeElement);
		const targetIndex = {
			ArrowDown: (index + 1) % items.length,
			ArrowUp: (index - 1 + items.length) % items.length,
			Home: 0,
			End: items.length - 1
		}[event.key];

		if (targetIndex !== undefined) {
			event.preventDefault();
			items[targetIndex].focus();
		}
	};
</script>

<div role="group" style:anchor-name={anchorName}>
	<button onclick={onClick} {disabled}>
		{#if contentOverride}
			{@render contentOverride()}
		{:else}
			{@render icon()} {selectedLabel}
		{/if}
	</button>
	{#if options.length > 1}
		<button
			class={['menu-button', { open: isOpen }]}
			popovertarget={menuId}
			aria-haspopup="menu"
			aria-expanded={isOpen}
			aria-label={menuLabel}
			title={menuLabel}
			onkeydown={handleMenuButtonKeydown}
			{disabled}
		>
			<ChevronDown />
		</button>
	{/if}
</div>

{#if options.length > 1}
	<div
		class="menu"
		id={menuId}
		popover
		role="menu"
		tabindex="-1"
		aria-label={menuLabel}
		style:position-anchor={anchorName}
		bind:this={menu}
		ontoggle={handleToggle}
		onkeydown={handleMenuKeydown}
	>
		{#each options as { value, label } (value)}
			<button role="menuitem" tabindex="-1" onclick={() => selectAndRun(value)}>{label}</button>
		{/each}
	</div>
{/if}

<style lang="scss">
	[role='group'] {
		margin-bottom: 0;
	}

	[role='group'] > .menu-button {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 3rem;
		padding: 0;
		background-color: var(--pico-form-element-background-color);
		border-color: var(--pico-primary-background);
		color: var(--pico-form-element-color);

		&:focus-visible {
			outline: 2px solid var(--pico-primary);
			outline-offset: -4px;
		}
	}

	.menu {
		padding: 0;
		background-color: var(--pico-dropdown-background-color);
		border: var(--pico-border-width) solid var(--pico-dropdown-border-color);
		border-radius: var(--pico-border-radius);
		box-shadow: var(--pico-dropdown-box-shadow);

		/* opens below the button, or above it if there is no space */
		@supports (anchor-name: --a) {
			inset: auto;
			top: anchor(bottom);
			left: anchor(left);
			width: anchor-size(width);
			margin: 0.25rem 0;
			position-try-fallbacks: flip-block;
		}

		/* bottom of the screen in browsers without anchor positioning */
		@supports not (anchor-name: --a) {
			inset: auto 0 0 0;
			width: auto;
			margin: 0;
		}

		button {
			display: block;
			width: 100%;
			background-color: transparent;
			border: none;
			border-radius: 0;
			box-shadow: none;
			color: var(--pico-dropdown-color);
			text-align: left;

			&:hover,
			&:focus-visible {
				background-color: var(--pico-dropdown-hover-background-color);
			}

			&:focus-visible {
				outline: 2px solid var(--pico-primary);
				outline-offset: -4px;
			}
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.menu-button :global(.lucide) {
			transition: rotate 0.15s ease;
		}

		.menu:popover-open {
			transition:
				opacity 0.15s ease,
				translate 0.15s ease;

			@starting-style {
				opacity: 0;
				translate: 0 -0.25rem;
			}
		}
	}

	.menu-button.open :global(.lucide) {
		rotate: 180deg;
	}
</style>

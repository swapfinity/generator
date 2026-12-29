<script lang="ts">
	import { Package, PackageOpen, Trash, X } from 'lucide-svelte';
	import { packageStore } from '../package.svelte';
	import { fly } from 'svelte/transition';
	import PackageExporter from '#lib/exporter/components/PackageExporter.svelte';
	import ClearPackageButton from './ClearPackageButton.svelte';
	import OpenInEditorButton from '#lib/shared/components/OpenInEditorButton.svelte';
	import {
		createVisibilityObserver,
		type VisibilityObserver
	} from '#lib/shared/utils/visibility-observer.ts';
	import LabelThumbnail from './LabelThumbnail.svelte';

	let isOpen = $state(false);
	let drawerContent = $state<HTMLElement>();
	let visibilityObserver = $state<VisibilityObserver | null>(null);

	// thumbnails are drawn when their row scrolls into view of the list
	$effect(() => {
		if (!drawerContent) {
			return;
		}
		const observer = createVisibilityObserver(drawerContent);
		visibilityObserver = observer;
		return () => {
			observer.disconnect();
			visibilityObserver = null;
		};
	});

	const toggleDrawer = () => {
		isOpen = !isOpen;
	};

	const closeDrawer = () => {
		isOpen = false;
	};
</script>

<button class="icon-button package-button" onclick={toggleDrawer}>
	{#if packageStore.isFull}
		<Package />
	{:else}
		<PackageOpen />
	{/if}

	{#if packageStore.count > 0}
		<span class="badge">{packageStore.count}</span>
	{/if}
</button>

{#if isOpen}
	<button class="backdrop" onclick={closeDrawer} aria-label="Close package drawer"></button>
	<div class="drawer" in:fly={{ x: 480, duration: 250 }} out:fly={{ x: 480, duration: 250 }}>
		<div class="drawer-upper">
			<div class="drawer-header">
				<h2>Package</h2>
				<button class="icon-button" onclick={closeDrawer}><X /></button>
			</div>
			<div class="drawer-content" bind:this={drawerContent}>
				{#if packageStore.isEmpty}
					<div class="empty-state">No labels added yet.</div>
				{:else}
					<table class="package-table">
						<tbody>
							{#each packageStore.entries as { label, filename }, i (filename)}
								<tr>
									<td><strong>{i + 1}</strong></td>
									<td>
										<LabelThumbnail {label} name={filename} {visibilityObserver} />
									</td>
									<td>
										<div class="action-container">
											<OpenInEditorButton {label} action={closeDrawer} />
											<button class="icon-button" onclick={() => packageStore.remove(i)}>
												<Trash />
											</button>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				{/if}
			</div>
		</div>
		<div class="drawer-footer">
			<div class="package-exporter"><PackageExporter /></div>
			<ClearPackageButton />
		</div>
	</div>
{/if}

<style lang="scss">
	.package-button {
		position: relative;
	}

	.badge {
		position: absolute;
		top: -0.25rem;
		right: -0.25rem;
		background: var(--pico-primary);
		color: white;
		border-radius: 50%;
		font-size: 0.7rem;
		width: 1.2rem;
		height: 1.2rem;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.backdrop {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.3);
		z-index: 10;
		padding: 0;
		cursor: default;
		border-radius: 0;
		border: none;
	}

	.drawer {
		position: fixed;
		top: 0;
		right: 0;
		height: 100%;
		width: min(480px, 100vw);
		background: var(--pico-background-color);
		z-index: 11;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 1rem;
		box-shadow: -4px 0 12px rgba(0, 0, 0, 0.2);
	}

	.drawer-upper {
		min-height: 0;
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.drawer-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 1rem;
	}

	.drawer-content {
		overflow-y: auto;
	}

	.drawer-footer {
		margin-top: calc(var(--pico-spacing) * 2);
		display: flex;
		flex-direction: column;
		gap: var(--pico-spacing);
	}

	.package-exporter {
		flex: 1;
	}

	.package-table {
		width: 100%;
		border-collapse: collapse;

		td {
			padding: 0.5rem;
			border-bottom: 1px solid var(--pico-muted-border-color);
			vertical-align: middle;
		}

		td:first-child {
			width: 2rem;
		}

		td:nth-child(2) {
			width: 100%;
		}

		td:last-child {
			width: 1%;
		}
	}

	.action-container {
		display: flex;
		align-items: center;
	}

	.empty-state {
		color: var(--pico-muted-color);
	}
</style>

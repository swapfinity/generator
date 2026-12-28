<script lang="ts">
	import { APP_VERSION } from '#lib/shared/version.ts';
</script>

<div class="footer-container">
	<div class="link-container">
		<span>{APP_VERSION}</span>
		<a
			href="https://github.com/swapfinity/generator?tab=GPL-3.0-1-ov-file#readme"
			target="_blank"
			rel="noopener noreferrer"
		>
			Licensed under GPL-3.0
		</a>
	</div>
	<div class="link-container">
		<a
			href="https://www.printables.com/@Kanelloupou/collections/2218776"
			target="_blank"
			rel="noopener noreferrer"
		>
			Printables
		</a>
		<a
			href="https://makerworld.com/de/collections/23800541-swapfinity"
			target="_blank"
			rel="noopener noreferrer"
		>
			Makerworld
		</a>
		<a
			href="https://github.com/swapfinity/generator/discussions"
			target="_blank"
			rel="noopener noreferrer"
		>
			Discussions
		</a>
		<a
			href="https://github.com/swapfinity/generator/issues/new"
			target="_blank"
			rel="noopener noreferrer"
		>
			Report Issues
		</a>
	</div>
</div>

<style lang="scss">
	.footer-container {
		display: flex;
		justify-content: space-between;
		align-items: center;
		border-top: var(--pico-border-width) solid var(--pico-muted-border-color);

		@media (max-width: 576px) {
			gap: var(--pico-spacing);
		}
	}

	.link-container {
		display: flex;
		flex-wrap: wrap;
		margin-right: 2rem;
		margin-left: 2rem;
		padding: 0.5rem 0;

		gap: 0 var(--pico-spacing);

		@media (max-width: 576px) {
			flex-direction: column;
			margin-right: 0;
			margin-left: 0;
		}

		a,
		span {
			white-space: nowrap;
		}
	}
</style>

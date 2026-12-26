<script lang="ts">
	import * as jscad from '@jscad/modeling';
	const { colors, measurements, transforms } = jscad;

	import { onDestroy, onMount } from 'svelte';
	import { Focus } from 'lucide-svelte';
	import type { Geom3 } from '@jscad/modeling/src/geometries/types';
	import type { GenerationResult } from '#lib/generation/types/generation-result.ts';
	import type { LabelPart3D, PartState } from '#lib/generation/types/label-part.ts';
	import { PART_STATE_COLORS } from '#lib/generation/general/part-state-colors.ts';
	import { hover } from '#lib/shared/has-hover.svelte.ts';

	// consts
	const RESIZE_TIMEOUT_MS = 50;
	const DEFAULT_CAMERA_POSITION = [5, -20, 30];
	const CAMERA_STATE_OVERRIDE = { position: DEFAULT_CAMERA_POSITION };
	const CAMERA_Y_OFFSET = 0.01; // prevents camera flipping in top-down view
	// different offsets per state prevent flickering where parts overlap
	const STATE_Z_OFFSETS: Record<PartState, number> = { OK: 0, WARN: 0.001, ERROR: 0.002 };
	const GRID_ENTITY = {
		visuals: {
			drawCmd: 'drawGrid',
			show: true,
			transparent: true,
			useVertexColors: false
		},
		size: [200, 200],
		ticks: [10, 1],
		color: [0.5, 0.5, 0.5, 0.3],
		subColor: [0.5, 0.5, 0.5, 0.1]
	};

	// props
	interface ModelViewerProps {
		generationResult: GenerationResult | null;
	}
	let { generationResult }: ModelViewerProps = $props();

	let viewerContainer: HTMLDivElement;
	let resizeObserver: ResizeObserver;
	let animationFrameId: number;

	// renderer state
	let rendererFunction: any = null;
	let renderOptions: any = null;
	let entitiesFromSolidsFunction: any = null;
	let camera: any = null;
	let perspectiveCamera: any = null;
	let renderState: any = null;
	let orbitControls: any = null;
	let updateView: boolean = true; // initial update needed

	let isRendererReady = $state(false);

	/**
	 * Returns a highlighted copy of the geometry if the part is not OK, otherwise the geometry itself.
	 */
	const toPreview = ({ geometry, state }: LabelPart3D): Geom3 => {
		const color = PART_STATE_COLORS[state];
		return color
			? colors.colorize(color, transforms.translateZ(STATE_Z_OFFSETS[state], geometry))
			: geometry;
	};

	const geometryToRender = $derived(generationResult?.parts3D.map(toPreview) ?? null);

	/**
	 * Refresh the entities in the viewer on change.
	 */
	$effect(() => {
		if (!isRendererReady) {
			return;
		}

		const refreshedEntities = geometryToRender
			? entitiesFromSolidsFunction({}, geometryToRender)
			: [];
		renderOptions.entities = [...refreshedEntities, GRID_ENTITY];
		rendererFunction(renderOptions);
	});

	/**
	 * Initial setup of the jscad renderer.
	 */
	onMount(async () => {
		if (!viewerContainer) {
			return;
		}

		// load JSCAD modules in onMount because window is needed for renderer
		const jscadRegl = await import('@jscad/regl-renderer');
		const { prepareRender, drawCommands, cameras, controls, entitiesFromSolids } = jscadRegl;
		entitiesFromSolidsFunction = entitiesFromSolids;

		// init camera & controls
		perspectiveCamera = cameras.perspective;
		camera = Object.assign({}, perspectiveCamera.defaults, CAMERA_STATE_OVERRIDE);
		perspectiveCamera.setProjection(camera, camera, {
			width: viewerContainer.clientWidth,
			height: viewerContainer.clientHeight
		});

		orbitControls = controls.orbit;

		renderState = {
			camera: camera,
			controls: orbitControls.defaults
		};

		rendererFunction = prepareRender({
			glOptions: { container: viewerContainer }
		});

		renderOptions = {
			camera: renderState.camera,
			drawCommands: {
				drawGrid: drawCommands.drawGrid,
				drawMesh: drawCommands.drawMesh,
				drawAxis: drawCommands.drawAxis,
				drawLines: drawCommands.drawLines
			},
			entities: [],
			rendering: {
				background: [0.12, 0.12, 0.12, 1.0], // sets the background color of the canvas
				ambientLightAmount: 0.4,
				diffuseLightAmount: 0.5,
				specularLightAmount: 0.02,
				materialShininess: 1.0
			}
		};

		let rotateDelta = [0, 0];
		let zoomDelta = 0;
		let pointerDown = false;
		let lastX = 0;
		let lastY = 0;

		const updateAndRender = () => {
			if (rotateDelta[0] || rotateDelta[1]) {
				const updated = orbitControls.rotate(
					{ controls: renderState.controls, camera: renderState.camera, speed: 0.002 },
					rotateDelta
				);
				renderState.controls = { ...renderState.controls, ...updated.controls };
				rotateDelta = [0, 0];
				updateView = true;
			}

			if (zoomDelta) {
				const updated = orbitControls.zoom(
					{ controls: renderState.controls, camera: renderState.camera, speed: 0.08 },
					zoomDelta
				);
				renderState.controls = { ...renderState.controls, ...updated.controls };
				zoomDelta = 0;
				updateView = true;
			}

			if (updateView || renderState.controls.changed) {
				updateView = false;

				const updates = orbitControls.update({
					controls: renderState.controls,
					camera: renderState.camera
				});
				renderState.controls = { ...renderState.controls, ...updates.controls };
				renderState.camera.position = updates.camera.position;
				perspectiveCamera.update(renderState.camera);
				rendererFunction(renderOptions);
			}

			animationFrameId = window.requestAnimationFrame(updateAndRender);
		};

		// add controls to viewer container
		viewerContainer.onpointerdown = (ev) => {
			pointerDown = true;
			lastX = ev.pageX;
			lastY = ev.pageY;
			viewerContainer.setPointerCapture(ev.pointerId);
		};
		viewerContainer.onpointermove = (ev) => {
			if (!pointerDown) {
				return;
			}
			rotateDelta[0] -= lastX - ev.pageX;
			rotateDelta[1] -= ev.pageY - lastY;
			lastX = ev.pageX;
			lastY = ev.pageY;
		};
		viewerContainer.onpointerup = (ev) => {
			pointerDown = false;
			viewerContainer.releasePointerCapture(ev.pointerId);
		};
		viewerContainer.onwheel = (ev) => {
			ev.preventDefault();
			zoomDelta += ev.deltaY;
		};

		// add resizeObserver to handle resizing
		let resizeTimeout: ReturnType<typeof setTimeout>;
		resizeObserver = new ResizeObserver(() => {
			clearTimeout(resizeTimeout);
			resizeTimeout = setTimeout(() => {
				const width = viewerContainer.clientWidth;
				const height = viewerContainer.clientHeight;
				perspectiveCamera.setProjection(camera, camera, { width, height });
				perspectiveCamera.update(camera);
				fitCameraToGeometry();
			}, RESIZE_TIMEOUT_MS);
		});

		resizeObserver.observe(viewerContainer);

		animationFrameId = window.requestAnimationFrame(updateAndRender);

		isRendererReady = true;
	});

	onDestroy(() => {
		resizeObserver?.disconnect();
		cancelAnimationFrame(animationFrameId);
	});

	const fitCameraToGeometry = () => {
		if (!isRendererReady || !geometryToRender) {
			return;
		}

		const [[minX, minY, minZ], [maxX, maxY, maxZ]] =
			measurements.measureAggregateBoundingBox(geometryToRender);

		// get dimensions & center of the overall bounding box
		const width = maxX - minX;
		const height = maxY - minY;
		const center = [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2];

		// calculate aspect ratio & field of views
		const aspect = viewerContainer.clientWidth / viewerContainer.clientHeight;
		const verticalFov = camera.fov;
		const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect);

		// calculate the distance needed to cover the whole geometry
		const distanceForHeight = height / (2 * Math.tan(verticalFov / 2));
		const distanceForWidth = width / (2 * Math.tan(horizontalFov / 2));
		const distance = Math.max(distanceForHeight, distanceForWidth);

		// update camera target & position
		camera.target = [...center];
		camera.position = [center[0], center[1] - CAMERA_Y_OFFSET, center[2] + distance * 1.1];

		renderState.controls = { ...orbitControls.defaults };
		renderState.camera = camera;

		perspectiveCamera.update(camera);
		updateView = true;
	};
</script>

<div class="viewer-container">
	<div bind:this={viewerContainer} class="jscad-container"></div>
	{#if generationResult?.timeSpent != null}
		<div
			class="time-spent-display"
			data-tooltip={hover.present ? 'Time spent for generation' : undefined}
		>
			{generationResult.timeSpent < 1 ? '<1' : Number(generationResult.timeSpent.toFixed(1))} ms
		</div>
	{/if}
	<button class="reset-view-button icon-button" onclick={fitCameraToGeometry}>
		<Focus />
	</button>
</div>

<style lang="scss">
	.viewer-container {
		position: relative;
		width: 100%;
		height: 100%;
	}

	.jscad-container {
		width: 100%;
		height: 100%;
		background: var(--pico-background-color);
		touch-action: none;
		border-radius: var(--pico-border-radius);
		background-color: var(--pico-card-background-color);
		border: var(--pico-border-width) solid var(--pico-card-border-color);
	}

	.reset-view-button {
		position: absolute;
		bottom: 0.5rem;
		right: 0.5rem;
	}

	.time-spent-display {
		position: absolute;
		bottom: 0.75rem;
		left: 0.25rem;
		padding: 0.25rem 0.75rem;
		font-size: 0.75rem;
		color: var(--pico-muted-color);
		&[data-tooltip] {
			border-bottom: none;
		}
	}
</style>

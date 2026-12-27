<script lang="ts">
	import { onMount } from 'svelte';
	import { playScene } from '$lib/scene';
	import {
		createFlakes,
		isSnowSeason,
		stepFlakes,
		type Flake,
		type Land,
		type Wind
	} from '$lib/snow';
	import { today } from '$lib/today';

	let { land }: { land?: Land } = $props();

	// Decided in the browser, so it follows the visitor's date.
	let active = $state(false);

	onMount(() => {
		active = isSnowSeason(today());
	});

	function snow(canvas: HTMLCanvasElement) {
		const color = getComputedStyle(canvas).color;
		let flakes: Flake[] = [];
		let width = 0;
		let height = 0;
		let wind: Wind | null = null;
		let lastMove = 0;

		return playScene(canvas, {
			resize(w, h) {
				width = w;
				height = h;
				flakes = createFlakes(w, h);
			},
			step(seconds, now) {
				// No recent movement means the pointer is still, so there is no wind.
				if (now - lastMove > 80) wind = null;
				stepFlakes(flakes, seconds, width, height, wind, land);
			},
			draw(ctx) {
				ctx.fillStyle = color;
				for (const flake of flakes) {
					ctx.globalAlpha = flake.alpha;
					ctx.beginPath();
					ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
					ctx.fill();
				}
			},
			pointerMove(x, y, now) {
				const seconds = (now - lastMove) / 1000;
				// After a pause the previous position says nothing about the speed.
				const previous = seconds > 0 && seconds < 0.1 ? wind : null;
				wind = {
					x,
					y,
					vx: previous ? (x - previous.x) / seconds : 0,
					vy: previous ? (y - previous.y) / seconds : 0
				};
				lastMove = now;
			}
		});
	}
</script>

{#if active}
	<canvas class="snow" aria-hidden="true" use:snow></canvas>
{/if}

<style>
	.snow {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		/* White would vanish on the cream background. */
		color: #8a8578;
		mask-image: linear-gradient(black 75%, transparent);
	}
</style>

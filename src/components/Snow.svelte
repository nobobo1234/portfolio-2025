<script lang="ts">
	import { onMount } from 'svelte';
	import { createFlakes, isSnowSeason, stepFlakes, type Flake, type Wind } from '$lib/snow';

	// Decided in the browser, so it follows the visitor's date.
	let active = $state(false);

	onMount(() => {
		active = isSnowSeason(new Date());
	});

	function snow(canvas: HTMLCanvasElement) {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		const color = getComputedStyle(canvas).color;
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

		let flakes: Flake[] = [];
		let width = 0;
		let height = 0;
		let wind: Wind | null = null;
		let lastMove = 0;
		let lastFrame = 0;
		let frame = 0;
		let visible = true;

		const draw = () => {
			ctx.clearRect(0, 0, width, height);
			ctx.fillStyle = color;
			for (const flake of flakes) {
				ctx.globalAlpha = flake.alpha;
				ctx.beginPath();
				ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
				ctx.fill();
			}
		};

		const loop = (now: number) => {
			// No recent movement means the pointer is still, so there is no wind.
			if (now - lastMove > 80) wind = null;
			stepFlakes(flakes, (now - lastFrame) / 1000, width, height, wind);
			lastFrame = now;
			draw();
			frame = requestAnimationFrame(loop);
		};

		const update = () => {
			cancelAnimationFrame(frame);
			if (reducedMotion.matches) {
				draw();
			} else if (visible) {
				lastFrame = performance.now();
				frame = requestAnimationFrame(loop);
			}
		};

		const onPointerMove = (e: PointerEvent) => {
			const rect = canvas.getBoundingClientRect();
			const x = e.clientX - rect.left;
			const y = e.clientY - rect.top;
			const now = performance.now();
			const seconds = (now - lastMove) / 1000;
			// After a pause the previous position says nothing about the speed.
			const moving = wind && seconds > 0 && seconds < 0.1;
			wind = {
				x,
				y,
				vx: moving ? (x - wind!.x) / seconds : 0,
				vy: moving ? (y - wind!.y) / seconds : 0
			};
			lastMove = now;
		};

		const resize = new ResizeObserver(() => {
			const ratio = Math.min(window.devicePixelRatio, 2);
			width = canvas.clientWidth;
			height = canvas.clientHeight;
			canvas.width = Math.round(width * ratio);
			canvas.height = Math.round(height * ratio);
			ctx.scale(ratio, ratio);
			flakes = createFlakes(width, height);
			draw();
		});
		const visibility = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			update();
		});

		resize.observe(canvas);
		visibility.observe(canvas);
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		reducedMotion.addEventListener('change', update);

		return {
			destroy() {
				cancelAnimationFrame(frame);
				resize.disconnect();
				visibility.disconnect();
				window.removeEventListener('pointermove', onPointerMove);
				reducedMotion.removeEventListener('change', update);
			}
		};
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

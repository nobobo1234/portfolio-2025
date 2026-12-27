<script lang="ts">
	import { nameWave, waveAt } from '$lib/name-wave';
	import { playScene } from '$lib/scene';
	import {
		createString,
		drawLine,
		movePointer,
		offsetAt,
		pluck,
		releaseStrings,
		stepStrings,
		type GuitarString,
		type Point
	} from '$lib/strings';
	import { drawSeated } from '$lib/walker';

	let { name }: { name: string } = $props();

	/** How long the figure keeps waving after a letter, in seconds. */
	const WAVING = 1.4;

	let string: GuitarString = createString(0, 0, 4.6, 1.2);
	let width = 0;
	let waving = 0;
	let wave = nameWave('');

	/** Makes the string vibrate for a letter, each one a bit further along. */
	export function pluckLetter(count: number) {
		pluck(string, (width * ((count % 7) + 1)) / 8, 12);
		waving = WAVING;
	}

	function play(canvas: HTMLCanvasElement) {
		const { color } = getComputedStyle(canvas);
		const ink = getComputedStyle(canvas).getPropertyValue('--ink');
		const still = window.matchMedia('(prefers-reduced-motion: reduce)');
		let time = 0;
		let pointer: Point | null = null;

		const seat = () => Math.max(width - 150, width * 0.8);
		/** The wave of the name, which leaves the figure in peace. */
		const heightAt = (x: number) => {
			const calm = 1 - Math.exp(-(((x - seat()) / 60) ** 2));
			return string.y + offsetAt(string, x, width) + waveAt(wave, x / width) * calm;
		};

		const scene = playScene(canvas, {
			resize(w, h) {
				width = w;
				string = createString(w, h * 0.55, 4.6, 1.2);
			},
			step(seconds) {
				time += seconds;
				waving = Math.max(0, waving - seconds);
				const target = nameWave(name);
				const ease = 1 - Math.exp(-5 * Math.min(seconds, 0.05));
				wave = wave.map((strength, i) => strength + (target[i] - strength) * ease);
				stepStrings([string], seconds);
			},
			draw(ctx) {
				if (still.matches) wave = nameWave(name);
				ctx.strokeStyle = color;
				ctx.lineWidth = string.thickness;
				drawLine(ctx, heightAt, width, 4);
				ctx.strokeStyle = ink;
				ctx.fillStyle = ink;
				drawSeated(ctx, seat(), heightAt(seat()), time, waving > 0);
			},
			pointerMove(x, y) {
				const next = { x, y };
				movePointer([string], pointer, next);
				pointer = next;
			},
			pointerEnd() {
				releaseStrings([string]);
				pointer = null;
			}
		});

		// A still image has to be drawn again when the name changes.
		$effect(() => {
			if (name !== undefined && still.matches) scene.redraw();
		});
		return scene;
	}
</script>

<canvas aria-hidden="true" use:play></canvas>

<style>
	canvas {
		display: block;
		width: 100%;
		height: 12rem;
		pointer-events: none;
		color: #cfcabd;
		--ink: white;
	}
</style>

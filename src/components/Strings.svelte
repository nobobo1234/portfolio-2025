<script lang="ts">
	import { playScene } from '$lib/scene';
	import {
		createStrings,
		movePointer,
		pluck,
		releaseStrings,
		stepStrings,
		type GuitarString,
		type Point
	} from '$lib/strings';

	/** Seconds in which the strings are drawn from left to right, after which they are strummed. */
	const REVEAL = 1.4;
	const STRUM_DELAY = 0.07;

	function guitar(canvas: HTMLCanvasElement) {
		const color = getComputedStyle(canvas).color;
		const still = window.matchMedia('(prefers-reduced-motion: reduce)');

		let strings: GuitarString[] = [];
		let width = 0;
		let height = 0;
		let age = 0;
		let strummed = 0;
		let untilPluck = 5;
		let pointer: Point | null = null;

		const stop = playScene(canvas, {
			resize(w, h) {
				width = w;
				height = h;
				strings = createStrings(w, h);
			},
			step(seconds) {
				age += seconds;

				if (strummed < strings.length && age > REVEAL + strummed * STRUM_DELAY) {
					pluck(strings[strummed], width * 0.3, 7);
					strummed += 1;
				}

				// Now and then a string sounds by itself, so there is movement without a mouse too.
				untilPluck -= seconds;
				if (untilPluck < 0) {
					const string = strings[Math.floor(Math.random() * strings.length)];
					if (!string.held) pluck(string, width * (0.2 + Math.random() * 0.6), 5);
					untilPluck = 3 + Math.random() * 3;
				}

				stepStrings(strings, seconds);
			},
			draw(ctx) {
				const progress = still.matches ? 1 : Math.min(age / REVEAL, 1);
				const revealed = width * (1 - (1 - progress) ** 3);

				ctx.save();
				ctx.beginPath();
				ctx.rect(0, 0, revealed, height);
				ctx.clip();
				ctx.strokeStyle = color;
				for (const string of strings) {
					ctx.lineWidth = string.thickness;
					ctx.beginPath();
					ctx.moveTo(0, string.y);
					ctx.quadraticCurveTo(string.bendX, string.y + string.offset * 2, width, string.y);
					ctx.stroke();
				}
				ctx.restore();
			},
			pointerMove(x, y) {
				const next = { x, y };
				movePointer(strings, pointer, next);
				pointer = next;
			},
			pointerEnd() {
				releaseStrings(strings);
				pointer = null;
			}
		});

		return { destroy: stop };
	}
</script>

<canvas class="strings" aria-hidden="true" use:guitar></canvas>

<style>
	.strings {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		color: rgba(138, 133, 120, 0.45);
	}
</style>

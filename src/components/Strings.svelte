<script lang="ts">
	import { playScene } from '$lib/scene';
	import {
		createStrings,
		drawLoadedString,
		drawString,
		MAX_BEND,
		movePointer,
		offsetAt,
		pluck,
		releaseStrings,
		stepStrings,
		stringAt,
		type GuitarString,
		type Point
	} from '$lib/strings';
	import { createWalker, drawWalker, hitsWalker, jump, stepWalker, type Walker } from '$lib/walker';

	/** Seconds in which the strings are drawn from left to right, after which they are strummed. */
	const REVEAL = 1.4;
	const STRUM_DELAY = 0.07;
	/** How far a tap bends a string, in px. */
	const TAP_BEND = 12;

	function guitar(canvas: HTMLCanvasElement) {
		const color = getComputedStyle(canvas).color;
		const still = window.matchMedia('(prefers-reduced-motion: reduce)');

		let strings: GuitarString[] = [];
		let width = 0;
		let height = 0;
		let age = 0;
		let strummed = 0;
		let pointer: Point | null = null;
		/** Walks in from the left once the strings have been strummed. */
		let walker: Walker | null = null;
		const ink = getComputedStyle(canvas).getPropertyValue('--color-text');

		const stop = playScene(canvas, {
			resize(w, h) {
				if (walker && width) walker.x *= w / width;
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

				stepStrings(strings, seconds);

				if (!walker && age > REVEAL + 1) walker = createWalker(-20);
				if (walker) stepWalker(walker, width, offsetAt(strings[0], walker.x, width), seconds);
			},
			draw(ctx) {
				const progress = still.matches ? 1 : Math.min(age / REVEAL, 1);
				const revealed = width * (1 - (1 - progress) ** 3);

				ctx.save();
				ctx.beginPath();
				ctx.rect(0, 0, revealed, height);
				ctx.clip();
				ctx.strokeStyle = color;
				// With reduced motion the walker simply stands on the string.
				const figure = walker ?? (still.matches ? createWalker(width * 0.72) : null);
				const [top, ...others] = strings;
				if (figure) drawLoadedString(ctx, top, width, figure.x, figure.sag);
				else drawString(ctx, top, width);
				for (const string of others) drawString(ctx, string, width);
				ctx.restore();

				if (figure) {
					ctx.strokeStyle = ink;
					ctx.fillStyle = ink;
					drawWalker(ctx, figure, top.y + figure.feet);
				}
			},
			pointerMove(x, y) {
				const next = { x, y };
				const before = strings[0].offset;
				movePointer(strings, pointer, next);
				pointer = next;

				// A string that slips off the pointer throws the walker into the air.
				const [top] = strings;
				const slipped = !top.held && Math.abs(top.offset) === MAX_BEND && top.offset !== before;
				if (walker && slipped) {
					jump(walker, 130 + 6 * Math.abs(offsetAt(top, walker.x, width)));
				}
			},
			pointerEnd() {
				releaseStrings(strings);
				pointer = null;
			},
			pointerDown(x, y) {
				if (walker && hitsWalker(walker, x, strings[0].y - y)) {
					jump(walker);
					return;
				}
				const string = stringAt(strings, y);
				if (string) pluck(string, x, TAP_BEND);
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

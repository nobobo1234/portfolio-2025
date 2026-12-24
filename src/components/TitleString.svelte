<script lang="ts">
	import { playScene } from '$lib/scene';
	import {
		createString,
		drawString,
		movePointer,
		pluck,
		releaseStrings,
		stepStrings,
		type Point
	} from '$lib/strings';

	const FREQUENCY = 4.2;
	const THICKNESS = 1.1;

	let string = createString(0, 0, FREQUENCY, THICKNESS);
	let width = 0;

	/** Makes the string vibrate, unless it still does. */
	export function sound() {
		if (!string.held && Math.abs(string.offset) < 1) pluck(string, width / 2, 9);
	}

	function play(canvas: HTMLCanvasElement) {
		const color = getComputedStyle(canvas).color;
		let sounded = false;
		let pointer: Point | null = null;

		const stop = playScene(canvas, {
			resize(w, h) {
				width = w;
				string = createString(w, h / 2, FREQUENCY, THICKNESS);
			},
			step(seconds) {
				// Once by itself when it scrolls into view, so it also happens without a mouse.
				if (!sounded) {
					sounded = true;
					sound();
				}
				stepStrings([string], seconds);
			},
			draw(ctx) {
				ctx.strokeStyle = color;
				drawString(ctx, string, width);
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

		return { destroy: stop };
	}
</script>

<canvas aria-hidden="true" use:play></canvas>

<style>
	canvas {
		display: block;
		width: 100%;
		/* Room for the furthest bend on both sides */
		height: 3.5rem;
		pointer-events: none;
		color: rgba(138, 133, 120, 0.8);
	}
</style>

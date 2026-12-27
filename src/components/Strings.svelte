<script lang="ts">
	import { playScene } from '$lib/scene';
	import { isSnowSeason, type Flake } from '$lib/snow';
	import {
		brush,
		createCover,
		dipAt,
		drawCover,
		drawCrumbs,
		land,
		shake,
		stepCover,
		tread,
		type SnowCover
	} from '$lib/snow-cover';
	import {
		createStrings,
		drawLine,
		drawString,
		MAX_BEND,
		movePointer,
		offsetAt,
		pluck,
		pullAt,
		releaseStrings,
		stepStrings,
		stringAt,
		type GuitarString,
		type Point
	} from '$lib/strings';
	import { today } from '$lib/today';
	import { createWalker, drawWalker, hitsWalker, jump, stepWalker, type Walker } from '$lib/walker';

	interface Props {
		/** Called when the visitor strikes a string, not for the strum at the start. */
		onstrike?: (string: number, at: Point, tapped: boolean) => void;
	}

	let { onstrike }: Props = $props();

	/** Seconds in which the strings are drawn from left to right, after which they are strummed. */
	const REVEAL = 1.4;
	const STRUM_DELAY = 0.07;
	/** How far a tap bends a string, in px. */
	const TAP_BEND = 12;

	/** How close the pointer has to be to sweep snow off the top string, in px. */
	const BRUSH = 28;

	let strings: GuitarString[] = [];
	let width = 0;
	let age = 0;
	/** Walks in from the left once the strings have been strummed. */
	let walker: Walker | null = null;
	/** Lies on the top string. */
	let cover: SnowCover = createCover(0, false);

	/** Height of the top string, with everything that pulls on it. */
	function topAt(x: number): number {
		const [top] = strings;
		const weight = walker ? walker.sag * pullAt(x, walker.x, width) : 0;
		return top.y + offsetAt(top, x, width) + dipAt(cover, x, width) + weight;
	}

	/** Lets most of the flakes that reach the top string land on it. */
	export function catchFlake({ x, y, radius }: Flake, fromY: number): boolean {
		if (age < REVEAL || x < 0 || x > width) return false;
		const ground = topAt(x);
		return fromY < ground && y >= ground && Math.random() < 0.6 && land(cover, x, radius);
	}

	/** Makes the walker jump, unless it already does. */
	export function startle(speed: number) {
		if (walker) jump(walker, speed);
	}

	function guitar(canvas: HTMLCanvasElement) {
		const style = getComputedStyle(canvas);
		const color = style.color;
		const ink = style.getPropertyValue('--color-text');
		const snow = style.getPropertyValue('--snow');
		const still = window.matchMedia('(prefers-reduced-motion: reduce)');

		let height = 0;
		let strummed = 0;
		let pointer: Point | null = null;

		return playScene(canvas, {
			resize(w, h) {
				if (walker && width) walker.x *= w / width;
				if (w !== width) cover = createCover(w, isSnowSeason(today()));
				// With reduced motion the walker simply stands on the string.
				if (still.matches) {
					walker ??= createWalker(w * 0.72);
					walker.feet = walker.sag + dipAt(cover, walker.x, w);
				}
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
				if (walker) {
					const { x, airborne } = walker;
					stepWalker(
						walker,
						width,
						offsetAt(strings[0], x, width) + dipAt(cover, x, width),
						seconds
					);
					if (airborne && !walker.airborne) shake(cover, x, 0.7, topAt, 60);
					else if (!airborne) tread(cover, x, seconds, walker.direction, topAt);
				}
				stepCover(cover, seconds, height);
			},
			draw(ctx) {
				const progress = still.matches ? 1 : Math.min(age / REVEAL, 1);
				const revealed = width * (1 - (1 - progress) ** 3);

				ctx.save();
				ctx.beginPath();
				ctx.rect(0, 0, revealed, height);
				ctx.clip();
				ctx.strokeStyle = color;
				const [top, ...others] = strings;
				for (const string of others) drawString(ctx, string, width);
				ctx.fillStyle = snow;
				drawCover(ctx, cover, topAt);
				ctx.lineWidth = top.thickness;
				drawLine(ctx, topAt, width, 12, walker?.x);
				ctx.restore();

				ctx.fillStyle = color;
				drawCrumbs(ctx, cover);

				if (walker) {
					ctx.strokeStyle = ink;
					ctx.fillStyle = ink;
					drawWalker(ctx, walker, top.y + walker.feet);
				}
			},
			pointerMove(x, y) {
				const next = { x, y };
				const [top] = strings;
				const before = strings.map(({ offset }) => offset);
				movePointer(strings, pointer, next);
				const slippedOff = strings.map(
					({ held, offset }, i) => !held && Math.abs(offset) === MAX_BEND && offset !== before[i]
				);
				if (pointer && Math.abs(y - top.y) < BRUSH) brush(cover, pointer.x, x, topAt);

				// A string that slips off the pointer throws the walker and the snow into the air.
				const [slipped] = slippedOff;
				if (walker && slipped) {
					jump(walker, 130 + 6 * Math.abs(offsetAt(top, walker.x, width)));
				}
				if (slipped) {
					const speed = pointer ? Math.abs(y - pointer.y) / BRUSH : 0;
					shake(cover, x, Math.min(Math.max(speed, 0.35), 1), topAt);
				}
				pointer = next;

				strings.forEach((string, i) => {
					if (slippedOff[i]) onstrike?.(i, { x, y: string.y }, false);
				});
			},
			pointerEnd() {
				releaseStrings(strings);
				pointer = null;
			},
			pointerDown(x, y, touch) {
				if (walker && hitsWalker(walker, x, strings[0].y - y)) {
					jump(walker);
					return;
				}
				const string = stringAt(strings, y);
				if (!string) return;
				pluck(string, x, TAP_BEND);
				if (string === strings[0]) shake(cover, x, 1, topAt);
				onstrike?.(strings.indexOf(string), { x, y: string.y }, touch);
			}
		});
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
		/* A shade darker than the background, on which white would vanish */
		--snow: #e9e5db;
	}
</style>

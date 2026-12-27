<script lang="ts">
	import type { Extra, Stage } from '$lib/extra';
	import { createExtras } from '$lib/extras';
	import { playScene } from '$lib/scene';
	import { extrasOn } from '$lib/season';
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
	/** What the season or a special day adds. */
	let extras: Extra[] = [];

	/** How far all strings hang down at a given x. */
	function droopAt(x: number): number {
		return extras.reduce((sum, extra) => sum + (extra.droopAt?.(stage, x) ?? 0), 0);
	}

	/** Height of the top string, with everything that pulls on it. */
	function topAt(x: number): number {
		const [top] = strings;
		const weight = walker ? walker.sag * pullAt(x, walker.x, width) : 0;
		return top.y + offsetAt(top, x, width) + dipAt(cover, x, width) + weight + droopAt(x);
	}

	function heightAt(string: number, x: number): number {
		if (string === 0) return topAt(x);
		return strings[string].y + offsetAt(strings[string], x, width) + droopAt(x);
	}

	let height = 0;
	let text = { left: 0, top: 0, right: 0, bottom: 0 };
	let ink = '';
	let paper = '';
	const stage: Stage = {
		get width() {
			return width;
		},
		get height() {
			return height;
		},
		get strings() {
			return strings;
		},
		get walker() {
			return walker;
		},
		get text() {
			return text;
		},
		get ink() {
			return ink;
		},
		get paper() {
			return paper;
		},
		heightAt
	};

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
		ink = style.getPropertyValue('--color-text');
		paper = style.getPropertyValue('--color-bg');
		const snow = style.getPropertyValue('--snow');
		const still = window.matchMedia('(prefers-reduced-motion: reduce)');

		const texts = [...(canvas.parentElement?.querySelectorAll<HTMLElement>('h2, h4') ?? [])];

		const date = today();
		extras = createExtras(extrasOn(date), date);
		const slack = extras.some((extra) => extra.droopAt);
		const walks = !extras.some((extra) => extra.replacesWalker);

		let strummed = 0;
		let pointer: Point | null = null;
		let lastMove = 0;

		const measureText = () => {
			text = {
				left: Math.min(...texts.map((node) => node.offsetLeft)),
				top: Math.min(...texts.map((node) => node.offsetTop)),
				right: Math.max(...texts.map((node) => node.offsetLeft + node.offsetWidth)),
				bottom: Math.max(...texts.map((node) => node.offsetTop + node.offsetHeight))
			};
		};
		// The text can take up more or less room in its own font.
		document.fonts.ready.then(measureText);

		/** The visitor made a string sound. */
		const struck = (i: number, x: number, tapped: boolean) => {
			for (const extra of extras) extra.plucked?.(stage, i, x);
			onstrike?.(i, { x, y: strings[i].y + droopAt(x) }, tapped);
		};

		return playScene(canvas, {
			resize(w, h) {
				if (walker && width) walker.x *= w / width;
				if (w !== width) cover = createCover(w, isSnowSeason(date));
				// With reduced motion the walker simply stands on the string.
				if (still.matches && walks) {
					walker ??= createWalker(w * 0.72);
					walker.feet = walker.sag + dipAt(cover, walker.x, w);
				}
				width = w;
				height = h;
				strings = createStrings(w, h);
				for (const { pitch = 1 } of extras) {
					for (const string of strings) string.frequency *= pitch;
				}
				measureText();
				for (const extra of extras) extra.resize?.(stage, still.matches);
			},
			step(seconds) {
				age += seconds;

				if (strummed < strings.length && age > REVEAL + strummed * STRUM_DELAY) {
					pluck(strings[strummed], width * 0.3, 7);
					strummed += 1;
				}

				stepStrings(strings, seconds);

				if (walks && !walker && age > REVEAL + 1) walker = createWalker(-20);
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
				// Capped so a tab that was in the background doesn't have to catch up.
				for (const extra of extras) extra.step?.(stage, Math.min(seconds, 0.05));
			},
			draw(ctx) {
				const progress = still.matches ? 1 : Math.min(age / REVEAL, 1);
				const revealed = width * (1 - (1 - progress) ** 3);

				ctx.save();
				ctx.beginPath();
				ctx.rect(0, 0, revealed, height);
				ctx.clip();
				for (const extra of extras) extra.drawBehind?.(ctx, stage);

				ctx.strokeStyle = color;
				const [top, ...others] = strings;
				others.forEach((string, i) => {
					if (!slack) return drawString(ctx, string, width);
					ctx.lineWidth = string.thickness;
					drawLine(ctx, (x) => heightAt(i + 1, x), width, 12);
				});
				ctx.fillStyle = snow;
				drawCover(ctx, cover, topAt);
				ctx.lineWidth = top.thickness;
				drawLine(ctx, topAt, width, 12, walker?.x);

				ctx.fillStyle = color;
				drawCrumbs(ctx, cover);

				if (walker) {
					ctx.strokeStyle = ink;
					ctx.fillStyle = ink;
					drawWalker(ctx, walker, top.y + walker.feet);
				}
				for (const extra of extras) extra.draw?.(ctx, stage);
				ctx.restore();
			},
			pointerMove(x, y, now) {
				// Slack strings are touched where they hang.
				const next = { x, y: y - droopAt(x) };
				const [top] = strings;
				const before = strings.map(({ offset }) => offset);
				movePointer(strings, pointer, next);
				const slippedOff = strings.map(
					({ held, offset }, i) => !held && Math.abs(offset) === MAX_BEND && offset !== before[i]
				);
				const seconds = (now - lastMove) / 1000;
				lastMove = now;
				// After a pause the previous position says nothing about the speed.
				if (pointer && seconds > 0 && seconds < 0.1) {
					const [vx, vy] = [(x - pointer.x) / seconds, (next.y - pointer.y) / seconds];
					for (const extra of extras) extra.wind?.(stage, { x, y, vx, vy });
				}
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

				strings.forEach((_, i) => {
					if (slippedOff[i]) struck(i, x, false);
				});
			},
			pointerEnd() {
				releaseStrings(strings);
				pointer = null;
			},
			pointerDown(x, y, touch) {
				if (extras.some((extra) => extra.tap?.(stage, x, y))) return;
				if (walker && hitsWalker(walker, x, strings[0].y - y)) {
					jump(walker);
					return;
				}
				const string = stringAt(strings, y - droopAt(x));
				if (!string) return;
				pluck(string, x, TAP_BEND);
				if (string === strings[0]) shake(cover, x, 1, topAt);
				struck(strings.indexOf(string), x, touch);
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

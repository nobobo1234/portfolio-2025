<script lang="ts">
	import { onMount } from 'svelte';
	import {
		createShow,
		drawShow,
		isNewYear,
		launch,
		newYear,
		stepShow,
		strike,
		type Dot
	} from '$lib/fireworks';
	import { playScene } from '$lib/scene';
	import type { Point } from '$lib/strings';
	import { today } from '$lib/today';

	interface Props {
		/** Called when a rocket bursts; `big` is the one with the year. */
		onburst: (big: boolean) => void;
	}

	let { onburst }: Props = $props();

	/** Room for the navigation, in px. */
	const NAVIGATION = 64;

	// Decided in the browser, so it follows the visitor's date.
	let year = $state<number>();

	const show = createShow();
	let width = 0;
	let colors: string[] = [];
	/** The part of the sky above the text, and the part behind it. */
	let sky = { top: 0, bottom: 0 };
	let text = { top: 0, bottom: 0 };
	let font = '';
	let dotGap = 0;

	onMount(() => {
		const date = today();
		if (isNewYear(date)) year = newYear(date);
	});

	/** Launches a rocket from the spot where a string was struck. */
	export function fire(string: number, from: Point, tapped: boolean) {
		if (!year || !width) return;
		const [ink, red, gold] = colors;
		if (strike(show, string, tapped)) {
			const middle = { x: width / 2, y: (sky.top + sky.bottom) / 2 };
			launch(show, from, middle, ink, drawYear(String(year), middle));
			return;
		}
		// High enough to leave room for the burst, if there is any.
		const lowest = Math.max(sky.bottom - 60, sky.top + 20);
		const to = {
			x: from.x + (Math.random() - 0.5) * 100,
			y: sky.top + Math.random() * (lowest - sky.top)
		};
		launch(show, from, to, [ink, ink, red, gold][Math.floor(Math.random() * 4)]);
	}

	/** The year as a grid of dots around a point, as large as the sky above the text allows. */
	function drawYear(label: string, middle: Point): Dot[] {
		const size = Math.max(40, Math.min(width * 0.3, (sky.bottom - sky.top) * 1.15, 230));
		const sheet = document.createElement('canvas');
		sheet.width = Math.ceil(size * 2.6);
		sheet.height = Math.ceil(size * 1.2);
		const ctx = sheet.getContext('2d');
		if (!ctx) return [];

		ctx.font = `700 ${size}px ${font}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(label, sheet.width / 2, sheet.height / 2);
		const { data } = ctx.getImageData(0, 0, sheet.width, sheet.height);

		dotGap = Math.max(3, size / 25);
		const [ink, red] = colors;
		const dots: Dot[] = [];
		for (let y = 0; y < sheet.height; y += dotGap) {
			for (let x = 0; x < sheet.width; x += dotGap) {
				const alpha = data[(Math.floor(y) * sheet.width + Math.floor(x)) * 4 + 3];
				if (alpha < 128) continue;
				// Not quite straight, like everything here.
				dots.push({
					x: middle.x + x - sheet.width / 2 + Math.random() - 0.5,
					y: middle.y + y - sheet.height / 2 + Math.random() - 0.5,
					color: Math.random() < 0.18 ? red : ink
				});
			}
		}
		return dots;
	}

	/** Keeps the text readable: whatever flies behind it is barely visible. */
	function visibility(y: number): number {
		const outside = Math.max(text.top - y, y - text.bottom, 0);
		return Math.min(1, 0.12 + outside / 40);
	}

	function play(canvas: HTMLCanvasElement) {
		const style = getComputedStyle(canvas);
		colors = ['--color-text', '--red', '--gold'].map((name) => style.getPropertyValue(name));
		font = style.getPropertyValue('--font-serif');
		const still = window.matchMedia('(prefers-reduced-motion: reduce)');
		const [title, subtitle] = canvas.parentElement?.querySelectorAll<HTMLElement>('h2, h4') ?? [];

		return playScene(canvas, {
			resize(w, h) {
				width = w;
				text = {
					top: title?.offsetTop ?? h * 0.4,
					bottom: subtitle ? subtitle.offsetTop + subtitle.offsetHeight : h * 0.6
				};
				sky = { top: NAVIGATION, bottom: Math.max(text.top - 24, NAVIGATION + 40) };
			},
			step(seconds) {
				stepShow(show, seconds, onburst);
			},
			draw(ctx) {
				if (!still.matches) drawShow(ctx, show, visibility, Math.min(1.7, dotGap * 0.34));
			}
		});
	}
</script>

{#if year}
	<canvas class="fireworks" aria-hidden="true" use:play></canvas>
{/if}

<style>
	.fireworks {
		--red: #a3261b;
		--gold: #c08a2b;
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>

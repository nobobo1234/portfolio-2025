<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { usePageScroll } from '$lib/page-scroll';
	import {
		closingLine,
		createStopwatch,
		elapsedSeconds,
		follow,
		isWorthFollowing,
		poseAfter,
		progressAt,
		readingRange,
		scrollForHeading,
		snoresAfter,
		startStopwatch,
		stopStopwatch,
		stringPosition
	} from '$lib/reading-companion';
	import { playScene } from '$lib/scene';
	import {
		createString,
		drawLine,
		MAX_BEND,
		movePointer,
		offsetAt,
		pullAt,
		releaseStrings,
		stepStrings,
		type Point
	} from '$lib/strings';
	import {
		createWalker,
		drawAsleep,
		drawSeated,
		drawWalker,
		hitsWalker,
		jump,
		stepWalker
	} from '$lib/walker';
	import { onMount } from 'svelte';

	interface Props {
		/** The text to read along with. */
		article: HTMLElement | undefined;
		/** Estimated reading time. */
		minutes: number;
	}

	interface Heading {
		label: string;
		scroll: number;
	}

	const TOO_SHORT = 'That was all of it. Too short to get the tightrope out.';
	/** Height of the string above the bottom of the canvas: enough to pull it down with him on it. */
	const STRING_BOTTOM = 32;
	const THICKNESS = 1.1;
	const DOT_GAP = 9;
	const UNREAD = 'rgba(255, 255, 255, 0.28)';
	const READ = '#fff';
	const DOT = '#77736a';
	const WAVE_SECONDS = 2.4;

	let { article, minutes }: Props = $props();

	const scrollTo = usePageScroll();
	const stopwatch = createStopwatch();

	let started = $state(false);
	let long = $state(false);
	let headings = $state<Heading[]>([]);
	let width = $state(0);
	let timeLine = $state('');

	let range = readingRange(0, 0);
	let progress = 0;
	let atEnd = false;
	let quiet = 0;
	let redraw = () => {};

	const closing = $derived(!started ? '' : long ? timeLine : TOO_SHORT);

	onMount(() => {
		// The height of the page changes when fonts and images arrive.
		const resize = new ResizeObserver(measure);
		resize.observe(document.body);
		return () => resize.disconnect();
	});

	afterNavigate(() => {
		// The page only scrolls back to the top after this, so the old position doesn't count.
		requestAnimationFrame(() => {
			if (!article) return;
			started = true;
			measure();
			keepTime();
		});
	});

	function measure() {
		if (!article || !started) return;
		range = readingRange(
			article.getBoundingClientRect().bottom + window.scrollY,
			document.documentElement.clientHeight
		);
		headings = [...article.querySelectorAll('h2, h3')]
			.map((node) => ({
				label: node.textContent?.trim() ?? '',
				scroll: scrollForHeading(node.getBoundingClientRect().top + window.scrollY, range)
			}))
			.filter(({ label }) => label);
		long = isWorthFollowing(range);
		track();
	}

	function track() {
		progress = progressAt(window.scrollY, range);
		atEnd = window.scrollY >= range.end - 2;
		if (atEnd && long && !timeLine) {
			const now = performance.now();
			timeLine = closingLine(elapsedSeconds(stopwatch, now), minutes);
			stopStopwatch(stopwatch, now);
		}
		redraw();
	}

	function onScroll() {
		if (!started) return;
		quiet = 0;
		track();
	}

	/** Only the time in which the piece can be seen counts. */
	function keepTime() {
		if (!started || timeLine) return;
		if (document.hidden) stopStopwatch(stopwatch, performance.now());
		else startStopwatch(stopwatch, performance.now());
	}

	const dotAt = (heading: Heading) => stringPosition(progressAt(heading.scroll, range), width);

	// Set from here, because the content security policy blocks style attributes.
	function place(node: HTMLElement, x: number) {
		const update = (x: number) => node.style.setProperty('--x', `${x}px`);
		update(x);
		return { update };
	}

	/** Keeps the label of a dot near the edge on the screen. */
	function side(x: number) {
		if (x < width * 0.35) return 'left';
		return x > width * 0.65 ? 'right' : 'center';
	}

	function play(canvas: HTMLCanvasElement) {
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		const walker = createWalker(0);
		walker.pause = Infinity;
		let string = createString(0, 0, 4.4, THICKNESS);
		let pointer: Point | null = null;
		let time = 0;
		let waving = 0;
		let cheered = false;

		const target = () => stringPosition(progress, width);
		const hop = (speed: number) => {
			quiet = 0;
			jump(walker, speed);
		};

		const scene = playScene(canvas, {
			resize(w, h) {
				width = w;
				string = createString(w, h - STRING_BOTTOM, 4.4, THICKNESS);
				walker.x = target();
			},
			step(seconds) {
				time += seconds;
				quiet += seconds;
				waving = Math.max(0, waving - seconds);
				stepStrings([string], seconds);

				// The walker only jumps and bends the string by himself. The reader moves him.
				walker.pause = Infinity;
				stepWalker(walker, width, offsetAt(string, walker.x, width), seconds);
				if (follow(walker, target(), Math.min(seconds, 0.05))) {
					quiet = 0;
					walker.pause = 0;
				} else if (atEnd && !cheered) {
					cheered = true;
					hop(210);
					waving = WAVE_SECONDS;
				}
			},
			draw(ctx) {
				const still = reducedMotion.matches;
				if (still) {
					walker.x = target();
					walker.pause = Infinity;
				}

				const { x } = walker;
				const heightAt = (at: number) =>
					string.y + offsetAt(string, at, width) + walker.sag * pullAt(at, x, width);

				ctx.lineWidth = THICKNESS;
				ctx.strokeStyle = UNREAD;
				drawLine(ctx, heightAt, width, 12, x);
				ctx.save();
				ctx.beginPath();
				ctx.rect(0, 0, x, canvas.clientHeight);
				ctx.clip();
				ctx.strokeStyle = READ;
				drawLine(ctx, heightAt, width, 12, x);
				ctx.restore();

				for (const heading of headings) {
					const dot = dotAt(heading);
					ctx.fillStyle = dot <= x + 1 ? READ : DOT;
					ctx.beginPath();
					ctx.arc(dot, string.y + DOT_GAP, 2, 0, Math.PI * 2);
					ctx.fill();
				}

				ctx.strokeStyle = ctx.fillStyle = READ;
				const pose = still ? 'standing' : poseAfter(quiet, atEnd);
				if (walker.airborne || walker.pause <= 0 || pose === 'standing') {
					drawWalker(ctx, walker, string.y + walker.feet);
				} else if (pose === 'sitting') {
					drawSeated(ctx, x, heightAt(x), waving > 0 ? time : 0, waving > 0);
				} else {
					drawAsleep(ctx, x, heightAt(x), snoresAfter(quiet));
				}
			},
			pointerMove(x, y) {
				const before = string.offset;
				movePointer([string], pointer, { x, y });
				pointer = { x, y };
				const slipped = !string.held && Math.abs(string.offset) === MAX_BEND;
				if (slipped && string.offset !== before) hop(190);
			},
			pointerEnd() {
				releaseStrings([string]);
				pointer = null;
			},
			pointerDown(x, y) {
				if (hitsWalker(walker, x, string.y - y)) hop(190);
			}
		});

		// The playing scene draws itself; this is for visitors who prefer reduced motion.
		redraw = () => reducedMotion.matches && scene.redraw();
		return {
			destroy() {
				redraw = () => {};
				scene.destroy();
			}
		};
	}
</script>

<svelte:window onscroll={onScroll} onresize={measure} />
<svelte:document onvisibilitychange={keepTime} />

<p class="closing" aria-live="polite">{closing}</p>

{#if started && long}
	<div class="strip">
		<canvas use:play aria-hidden="true"></canvas>
		{#if headings.length > 0}
			<nav aria-label="Sections of this piece">
				{#each headings as heading, i (i)}
					{@const x = dotAt(heading)}
					<button
						class="dot dot--{side(x)}"
						aria-label={heading.label}
						use:place={x}
						onclick={() => scrollTo(heading.scroll)}
					>
						<span class="dot__label" aria-hidden="true">{heading.label}</span>
					</button>
				{/each}
			</nav>
		{/if}
	</div>
{/if}

<style lang="scss">
	.closing {
		/* Room for two lines, so nothing moves when they appear. */
		min-height: 2.8em;
		font-size: 2rem;
		font-style: italic;
		line-height: 1.4;
		color: #aaa59a;

		@media (max-width: 768px) {
			font-size: 1.5rem;
		}
	}

	.strip {
		position: fixed;
		inset: auto 0 0;
		z-index: 5;
		box-sizing: content-box;
		height: 96px;
		padding-bottom: env(safe-area-inset-bottom, 0px);
		background: linear-gradient(transparent, var(--color-bg-dark) 35%);
		pointer-events: none;
		animation: appear 0.4s ease;

		/* On a phone held sideways it would take a third of the screen. */
		@media (max-height: 480px), print {
			display: none;
		}
		@media (prefers-reduced-motion: reduce) {
			animation: none;
		}
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}

	canvas {
		display: block;
		width: 100%;
		/* Taller than the strip, so there is room to jump. */
		height: 126px;
		margin-top: -30px;
	}

	.dot {
		position: absolute;
		top: 57px;
		left: var(--x);
		width: 32px;
		height: 32px;
		margin-left: -16px;
		padding: 0;
		border: none;
		background: none;
		color: white;
		cursor: pointer;
		pointer-events: auto;

		&:focus-visible {
			outline: 1px solid white;
			outline-offset: -4px;
			border-radius: 50%;
		}
	}

	.dot__label {
		position: absolute;
		/* Above the walker's head: he ends up right below it after a click. */
		bottom: 78px;
		left: 50%;
		width: max-content;
		max-width: min(32rem, 60vw);
		padding: 0.1rem 0.6rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		transform: translateX(-50%);
		background-color: var(--color-bg-dark);
		font-family: var(--font-serif);
		font-size: 1.4rem;
		font-style: italic;
		opacity: 0;
		transition: opacity 0.2s;
		pointer-events: none;
	}

	.dot--left .dot__label {
		left: 0;
		transform: none;
	}

	.dot--right .dot__label {
		right: 0;
		left: auto;
		transform: none;
	}

	.dot:focus-visible .dot__label {
		opacity: 1;
	}

	/* On a touch screen the label would stay after the tap. */
	@media (hover: hover) {
		.dot:hover .dot__label {
			opacity: 1;
		}
	}
</style>

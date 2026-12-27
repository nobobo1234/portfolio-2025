<script lang="ts">
	import {
		createClothesline,
		hang,
		letGo,
		linePoints,
		PEG_LIFE,
		pegAt,
		pegPosition,
		picturePlacement,
		popPeg,
		pull,
		SAG,
		stepClothesline,
		walkerHeight
	} from '$lib/clothesline';
	import { playScene } from '$lib/scene';
	import { drawSeated, drawWalker } from '$lib/walker';

	interface Props {
		src: string;
		alt: string;
		/** Which side stays in view when the picture is cropped, one of BANNER_FOCUS. */
		focus?: string;
	}

	let { src, alt, focus = 'center' }: Props = $props();

	/** A finger moves a little during a tap, and the browser may shift the click a few pixels. */
	const TAP = 14;
	/** The pegs hold the picture this far below the string. */
	const GRIP = 3;

	let picture: HTMLImageElement;
	let canvas: HTMLCanvasElement;
	let overPeg = $state(false);

	function drawPeg(ctx: CanvasRenderingContext2D, x: number, y: number, rotation: number) {
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(rotation);
		ctx.fillStyle = '#c9a97a';
		ctx.strokeStyle = '#8a6f47';
		ctx.lineWidth = 0.8;
		ctx.beginPath();
		ctx.roundRect(-3.5, -9, 7, 22, 1.5);
		ctx.fill();
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(0, -9);
		ctx.lineTo(0, 13);
		ctx.moveTo(-3.5, 0);
		ctx.lineTo(3.5, 0);
		ctx.stroke();
		ctx.restore();
	}

	function play(container: HTMLElement) {
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		const controller = new AbortController();
		const { signal } = controller;
		const ink = getComputedStyle(container).color;
		const stringColor = getComputedStyle(canvas).color;

		let line = createClothesline();
		/** Height of the resting string in the canvas. */
		let top = 0;
		/** Where the pointer went down, and whether it is still holding the picture. */
		let start = { x: 0, y: 0 };
		let holding = false;

		// Through the CSSOM: the CSP blocks inline styles in server-rendered HTML.
		const place = () => {
			const { x, y, angle } = picturePlacement(line);
			const away = Math.abs(x) + Math.abs(y) + Math.abs(angle) > 0;
			picture.style.transform = away ? `translate(${x}px, ${y}px) rotate(${angle}rad)` : '';
		};

		const measure = (width: number) => {
			const style = getComputedStyle(container);
			top = picture.offsetTop - SAG - GRIP;
			hang(line, {
				width,
				left: picture.offsetLeft,
				pictureWidth: picture.offsetWidth,
				floor: parseFloat(style.paddingBottom) * 0.9
			});
			place();
		};

		const scene = playScene(canvas, {
			resize: measure,
			step(seconds) {
				stepClothesline(line, seconds);
				place();
			},
			draw(ctx) {
				ctx.save();
				ctx.translate(0, top);

				ctx.strokeStyle = stringColor;
				ctx.lineWidth = 1.2;
				ctx.beginPath();
				for (const { x, y } of linePoints(line)) ctx.lineTo(x, y);
				ctx.stroke();

				const { angle } = picturePlacement(line);
				for (const side of [0, 1] as const) {
					if (line.pegs[side] !== 'on') continue;
					const { x, y } = pegPosition(line, side);
					drawPeg(ctx, x, y, angle);
				}
				for (const peg of line.fallen) {
					ctx.globalAlpha = 1 - peg.age / PEG_LIFE;
					drawPeg(ctx, peg.x, peg.y, peg.rotation);
				}
				ctx.globalAlpha = 1;

				const { walker, job, timer } = line;
				const y = walkerHeight(line);
				ctx.strokeStyle = ctx.fillStyle = ink;
				if (job === 'sit') drawSeated(ctx, walker.x, y, 0, false);
				else {
					// Bobs up and down with the effort of pulling the picture up.
					const effort = job === 'fix' && timer > 0 ? Math.abs(Math.sin(timer * 12)) * 5 : 0;
					drawWalker(ctx, walker, y - effort);
					if (job === 'fetch' && timer <= 0) {
						drawPeg(ctx, walker.x + walker.direction * 15, y - 33, 0.5);
					}
				}
				ctx.restore();
			},
			pointerMove(x, y) {
				overPeg = pegAt(line, x, y - top) !== null;
			},
			pointerEnd() {
				holding = false;
				letGo(line);
			}
		});

		container.addEventListener(
			'pointerdown',
			(e) => {
				start = { x: e.clientX, y: e.clientY };
				if (e.target !== picture || !e.isPrimary || e.button !== 0 || reducedMotion.matches) return;
				holding = true;
				picture.setPointerCapture(e.pointerId);
			},
			{ signal }
		);
		picture.addEventListener(
			'pointermove',
			(e) => {
				// Once a peg shoots loose the picture slips out of the hand.
				if (holding && e.isPrimary && pull(line, e.clientX - start.x)) holding = false;
			},
			{ signal }
		);
		const release = () => {
			holding = false;
			letGo(line);
		};
		// Also fires when the browser takes over to scroll.
		picture.addEventListener('lostpointercapture', release, { signal });
		// A click instead of a press, so scrolling with a finger on a peg leaves it alone.
		container.addEventListener(
			'click',
			(e) => {
				if (reducedMotion.matches || Math.hypot(e.clientX - start.x, e.clientY - start.y) > TAP)
					return;
				const rect = canvas.getBoundingClientRect();
				const side = pegAt(line, e.clientX - rect.left, e.clientY - rect.top - top);
				if (side !== null) popPeg(line, side);
			},
			{ signal }
		);
		reducedMotion.addEventListener(
			'change',
			() => {
				// Nobody is coming to repair it anymore, so it goes back in place at once.
				if (!reducedMotion.matches) return;
				line = createClothesline();
				measure(canvas.clientWidth);
				scene.redraw();
			},
			{ signal }
		);

		return {
			destroy() {
				controller.abort();
				scene.destroy();
			}
		};
	}
</script>

<div class="clothesline" class:over-peg={overPeg} use:play>
	<img bind:this={picture} class="picture picture--{focus}" {src} {alt} draggable="false" />
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
</div>

<style>
	.clothesline {
		position: relative;
		z-index: 1;
		/* Leaves room for the walker below the navigation. */
		padding-top: 8.5rem;
		/* Also the distance the picture can drop before it lands on the title. */
		padding-bottom: 5rem;
		color: var(--color-text);

		@media (max-width: 768px) {
			padding-bottom: 4rem;
		}
	}

	.picture {
		display: block;
		width: min(62rem, 100% - 6rem);
		margin: 0 auto;
		/* Keeps its own shape within limits, so the title stays in reach. */
		aspect-ratio: auto 16 / 10;
		min-height: 12rem;
		max-height: max(18rem, 58svh);
		object-fit: cover;
		object-position: center top;
		transform-origin: top center;
		box-shadow:
			0 0 0 1px rgba(0, 0, 0, 0.08),
			0 10px 30px rgba(18, 18, 18, 0.08);
		cursor: grab;
		user-select: none;
		-webkit-user-drag: none;
		/* Vertical swipes keep scrolling the page. */
		touch-action: pan-y pinch-zoom;

		@media (max-width: 768px) {
			width: calc(100% - 3rem);
			min-height: 9rem;
		}

		&:active {
			cursor: grabbing;
		}
	}

	.picture--left {
		object-position: left top;
	}

	.picture--right {
		object-position: right top;
	}

	.over-peg,
	.over-peg .picture {
		cursor: pointer;
	}

	canvas {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		color: rgba(138, 133, 120, 0.8);
	}

	@media (prefers-reduced-motion: reduce) {
		.picture,
		.picture:active {
			cursor: auto;
		}
	}
</style>

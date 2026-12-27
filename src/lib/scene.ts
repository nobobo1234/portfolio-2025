export interface Scene {
	resize(width: number, height: number): void;
	/** Moves the scene forward. Never called for visitors who prefer reduced motion. */
	step(seconds: number, now: number): void;
	draw(ctx: CanvasRenderingContext2D): void;
	/** Pointer position in canvas pixels, only while the scene is playing. */
	pointerMove?(x: number, y: number, now: number): void;
	pointerEnd?(): void;
	/** `touch` is false for a mouse. */
	pointerDown?(x: number, y: number, touch: boolean): void;
}

/**
 * Plays a scene on a canvas that fills its container. Pauses while the canvas is off screen and
 * shows a still image to visitors who prefer reduced motion. The result can be returned from a
 * Svelte action; `redraw` updates the still image.
 */
export function playScene(
	canvas: HTMLCanvasElement,
	scene: Scene
): { destroy: () => void; redraw: () => void } {
	const ctx = canvas.getContext('2d');
	if (!ctx) return { destroy: () => {}, redraw: () => {} };

	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
	const controller = new AbortController();
	const { signal } = controller;

	let width = 0;
	let height = 0;
	let frame = 0;
	let lastFrame = 0;
	let visible = false;
	let playing = false;

	const draw = () => {
		ctx.clearRect(0, 0, width, height);
		scene.draw(ctx);
	};

	const loop = (now: number) => {
		scene.step(Math.max(now - lastFrame, 0) / 1000, now);
		lastFrame = now;
		draw();
		frame = requestAnimationFrame(loop);
	};

	const update = () => {
		cancelAnimationFrame(frame);
		playing = visible && !reducedMotion.matches;
		if (playing) {
			lastFrame = performance.now();
			frame = requestAnimationFrame(loop);
		} else {
			scene.pointerEnd?.();
			draw();
		}
	};

	const resize = new ResizeObserver(() => {
		const ratio = Math.min(window.devicePixelRatio, 2);
		width = canvas.clientWidth;
		height = canvas.clientHeight;
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(height * ratio);
		ctx.scale(ratio, ratio);
		scene.resize(width, height);
		draw();
	});
	const visibility = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		update();
	});

	const onPointerMove = (e: PointerEvent) => {
		if (!playing) return;
		const rect = canvas.getBoundingClientRect();
		scene.pointerMove?.(e.clientX - rect.left, e.clientY - rect.top, performance.now());
	};
	const onPointerDown = (e: PointerEvent) => {
		if (!playing) return;
		const rect = canvas.getBoundingClientRect();
		scene.pointerDown?.(e.clientX - rect.left, e.clientY - rect.top, e.pointerType !== 'mouse');
	};
	const onPointerEnd = () => scene.pointerEnd?.();

	resize.observe(canvas);
	visibility.observe(canvas);
	reducedMotion.addEventListener('change', update, { signal });
	window.addEventListener('pointermove', onPointerMove, { passive: true, signal });
	window.addEventListener('pointerdown', onPointerDown, { passive: true, signal });
	// A lifted finger is gone, while a mouse is still there after a click.
	window.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && onPointerEnd(), {
		signal
	});
	window.addEventListener('pointercancel', onPointerEnd, { signal });
	document.documentElement.addEventListener('pointerleave', onPointerEnd, { signal });

	return {
		destroy() {
			cancelAnimationFrame(frame);
			resize.disconnect();
			visibility.disconnect();
			controller.abort();
		},
		redraw: draw
	};
}

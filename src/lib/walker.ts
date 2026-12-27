/** A small tightrope walker. Heights are in px relative to the resting string, down is positive. */
export interface Walker {
	x: number;
	direction: 1 | -1;
	/** Height of the feet. */
	feet: number;
	velocity: number;
	airborne: boolean;
	/** How far the string bends under the walker. */
	sag: number;
	sagVelocity: number;
	/** Progress of the walking movement, in radians. */
	stride: number;
	/** Seconds until the next pause, and what is left of the current one. */
	untilPause: number;
	pause: number;
}

const SPEED = 26;
const STRIDE = 6.5;
const GRAVITY = 620;
/** Bend of the string while the walker stands still on it. */
export const WEIGHT = 9;
const STIFFNESS = 300;
const DAMPING = 6;
const SUBSTEP = 1 / 240;

export function createWalker(x: number): Walker {
	return {
		x,
		direction: 1,
		feet: WEIGHT,
		velocity: 0,
		airborne: false,
		sag: WEIGHT,
		sagVelocity: 0,
		stride: 0,
		untilPause: 9,
		pause: 0
	};
}

export function jump(walker: Walker, speed = 230): void {
	if (walker.airborne) return;
	walker.airborne = true;
	walker.velocity = -speed;
	// The string springs back once the weight is gone.
	walker.sagVelocity = 0;
}

/**
 * Moves the walker, mutating it in place.
 * @param vibration Height of the vibrating string at the walker, without the walker's weight.
 */
export function stepWalker(
	walker: Walker,
	width: number,
	vibration: number,
	seconds: number,
	random: () => number = Math.random
): void {
	// Capped so a tab that was in the background doesn't have to catch up.
	const elapsed = Math.min(seconds, 0.05);
	const steps = Math.ceil(elapsed / SUBSTEP);
	const dt = steps > 0 ? elapsed / steps : 0;

	for (let i = 0; i < steps; i++) {
		const target = walker.airborne ? 0 : WEIGHT;
		walker.sagVelocity += (STIFFNESS * (target - walker.sag) - DAMPING * walker.sagVelocity) * dt;
		walker.sag += walker.sagVelocity * dt;

		if (!walker.airborne) continue;
		walker.velocity += GRAVITY * dt;
		walker.feet += walker.velocity * dt;
		if (walker.velocity > 0 && walker.feet >= walker.sag + vibration) {
			walker.airborne = false;
			walker.sagVelocity = walker.velocity * 0.6;
			walker.velocity = 0;
		}
	}

	if (walker.airborne) return;
	walker.feet = walker.sag + vibration;

	if (walker.pause > 0) {
		walker.pause -= elapsed;
		// Sometimes the walker changes its mind.
		if (walker.pause <= 0 && random() < 0.35) walker.direction = walker.direction === 1 ? -1 : 1;
		return;
	}

	walker.untilPause -= elapsed;
	if (walker.untilPause <= 0) {
		walker.pause = 1.2 + random() * 1.6;
		walker.untilPause = 7 + random() * 7;
		return;
	}

	walker.x += walker.direction * SPEED * elapsed;
	walker.stride += STRIDE * elapsed;

	const margin = Math.max(28, width * 0.06);
	if (walker.x > width - margin) walker.direction = -1;
	if (walker.x < margin) walker.direction = 1;
}

/** Whether a point is on the walker, with some room for fingers. */
export function hitsWalker(walker: Walker, x: number, heightAboveString: number): boolean {
	return Math.hypot(x - walker.x, heightAboveString + walker.feet - 23) < 32;
}

function line(ctx: CanvasRenderingContext2D, ...points: [number, number][]): void {
	ctx.beginPath();
	for (const [x, y] of points) ctx.lineTo(x, y);
	ctx.stroke();
}

function drawHead(ctx: CanvasRenderingContext2D): void {
	const dot = (x: number, y: number, radius: number) => {
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, Math.PI * 2);
		ctx.fill();
	};
	dot(2, -40, 5.5);
	// Curls
	dot(-3, -42, 2.7);
	dot(-0.5, -46, 2.7);
	dot(4, -46.5, 2.7);
	dot(7.3, -43, 2.5);
}

function setPen(ctx: CanvasRenderingContext2D): void {
	ctx.lineWidth = 1.7;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
}

/** The arms keep balance: they swing while walking and when the string moves. */
function balanceOf(walker: Walker): number {
	return Math.sin(walker.stride / 2) * 3 + walker.sagVelocity * 0.04;
}

/** How far the walker leans over, in radians. */
export function leanOf(walker: Walker): number {
	return walker.airborne ? 0 : balanceOf(walker) * 0.015;
}

/** Draws the walker with its feet at the given height, in the current stroke and fill color. */
export function drawWalker(ctx: CanvasRenderingContext2D, walker: Walker, y: number): void {
	const walking = !walker.airborne && walker.pause <= 0;
	const step = walker.airborne ? 0.9 : walking ? Math.sin(walker.stride) : 0.25;
	const balance = balanceOf(walker);
	const arms = walker.airborne ? [-41, -41] : [-29 + balance, -29 - balance];

	ctx.save();
	ctx.translate(walker.x, y);
	ctx.scale(walker.direction, 1);
	ctx.rotate(leanOf(walker));
	setPen(ctx);

	for (const side of [1, -1]) {
		const foot = side * step * 7;
		line(ctx, [0, -17], [3 + side * step * 3, -9], [foot, 0], [foot + 3, 0]);
	}
	line(ctx, [0, -17], [1, -33]);
	line(ctx, [-13, arms[0]], [1, -30], [14, arms[1]]);
	drawHead(ctx);
	ctx.restore();
}

/** Draws the same figure sitting on the string at the given height, dangling its legs. */
export function drawSeated(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	time: number,
	waving: boolean
): void {
	const swing = Math.sin(time * 1.7) * 2.5;

	ctx.save();
	// The hips, 17px above the feet of the standing figure, rest on the string.
	ctx.translate(x, y + 16);
	ctx.scale(-1, 1);
	setPen(ctx);

	line(ctx, [0, -17], [9, -16], [10 + swing, -5], [13 + swing, -5]);
	line(ctx, [0, -17], [8, -15], [8 - swing, -3], [11 - swing, -3]);
	line(ctx, [0, -17], [1, -33]);
	line(ctx, [1, -30], [-7, -18]);
	if (waving) line(ctx, [1, -30], [10, -38], [13 + Math.sin(time * 14) * 4, -48]);
	else line(ctx, [1, -30], [8, -22]);
	drawHead(ctx);
	ctx.restore();
}

/**
 * Draws the same figure asleep on its back on the string at the given height, with a z for every
 * snore.
 */
export function drawAsleep(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	snores: number
): void {
	ctx.save();
	ctx.translate(x, y - 3);
	setPen(ctx);

	line(ctx, [-12, 0], [6, 0]);
	line(ctx, [6, 0], [14, -8], [20, 0], [23, 0]);
	line(ctx, [6, 0], [16, -1], [25, -1]);
	line(ctx, [-9, -1], [-3, -6], [3, -3]);

	ctx.save();
	// The standing head, turned a quarter so it lies at the end of the body.
	ctx.translate(-12, 0);
	ctx.rotate(-Math.PI / 2);
	ctx.translate(2, 34);
	drawHead(ctx);
	ctx.restore();

	for (let i = 0; i < snores; i++) {
		ctx.font = `italic ${11 + i * 4}px 'Newsreader Variable', serif`;
		ctx.globalAlpha = 1 - i * 0.25;
		ctx.fillText('z', -10 + i * 9, -14 - i * 9);
	}
	ctx.restore();
}

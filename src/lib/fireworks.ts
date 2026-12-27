import type { Point } from './strings';

/** A dot in the picture that the big one draws. */
export interface Dot extends Point {
	color: string;
}

interface Rocket extends Point {
	vx: number;
	vy: number;
	color: string;
	trail: Point[];
	/** What the sparks have to form. Without it they simply burst. */
	dots?: Dot[];
}

interface Spark extends Point {
	vx: number;
	vy: number;
	/** Seconds left, and how many it started with. */
	life: number;
	lifetime: number;
	color: string;
	shape: 'line' | 'dot';
	drag: number;
	gravity: number;
	/** Place in the picture, and the seconds it stays there before it falls. */
	target?: Point;
	hold: number;
}

export interface Show {
	rockets: Rocket[];
	sparks: Spark[];
	/** Seconds since the start. */
	time: number;
	/** When the big one can be launched again. */
	readyAt: number;
	/** When each string was last struck. */
	struck: Map<number, number>;
	taps: number;
}

const STRINGS = 5;
const TAPS = 5;
/** Seconds within which all strings have to be struck. */
const SWEEP = 0.9;
const REST = 7;
const GRAVITY = 260;
const MAX_ROCKETS = 16;
const TRAIL = 9;

/** The three ways to burst. */
const BURSTS = [
	{ count: 14, shape: 'line', life: 1.35, gravity: 40, uneven: true },
	{ count: 22, shape: 'dot', life: 1.35, gravity: 40, uneven: false },
	{ count: 11, shape: 'line', life: 2, gravity: 130, uneven: true }
] as const;

const between = (min: number, max: number) => min + Math.random() * (max - min);

export function isNewYear(date: Date): boolean {
	const [month, day] = [date.getMonth(), date.getDate()];
	return (month === 11 && day === 31) || (month === 0 && day === 1);
}

/** The year that is being celebrated. */
export function newYear(date: Date): number {
	return date.getFullYear() + (date.getMonth() === 11 ? 1 : 0);
}

export function createShow(): Show {
	return { rockets: [], sparks: [], time: 0, readyAt: 0, struck: new Map(), taps: 0 };
}

/**
 * Registers that a string was struck. Returns whether that earns the big one: all strings in one
 * sweep, or a few taps on a touch screen, where sweeping would scroll the page.
 */
export function strike(show: Show, string: number, tapped: boolean): boolean {
	if (show.time < show.readyAt) return false;

	show.struck.set(string, show.time);
	if (tapped) show.taps += 1;
	const recent = [...show.struck.values()].filter((time) => show.time - time < SWEEP);
	if (recent.length < STRINGS && show.taps < TAPS) return false;

	show.readyAt = show.time + REST;
	show.struck.clear();
	show.taps = 0;
	return true;
}

/** Launches a rocket that bursts at `to`, into the given picture if there is one. */
export function launch(show: Show, from: Point, to: Point, color: string, dots?: Dot[]): void {
	if (show.rockets.length >= MAX_ROCKETS && !dots) return;

	const speed = Math.sqrt(2 * GRAVITY * Math.max(from.y - to.y, 1));
	show.rockets.push({
		...from,
		vx: ((to.x - from.x) * GRAVITY) / speed,
		vy: -speed,
		color,
		trail: [],
		dots
	});
}

function burst({ x, y, color, dots }: Rocket): Spark[] {
	if (dots) {
		return dots.map((target) => ({
			x,
			y,
			vx: between(-14, 14),
			vy: between(-10, 10),
			life: 1.3,
			lifetime: 1.3,
			color: target.color,
			shape: 'dot',
			drag: 0,
			gravity: 90,
			target,
			hold: between(2.6, 3.4)
		}));
	}

	const { count, shape, life, gravity, uneven } = BURSTS[Math.floor(Math.random() * BURSTS.length)];
	const speed = between(210, 290);
	const turn = Math.random();
	return Array.from({ length: count }, (_, i) => {
		const angle = ((i + turn) / count) * Math.PI * 2;
		const own = speed * (uneven ? between(0.75, 1.1) : 1);
		return {
			x,
			y,
			vx: Math.cos(angle) * own,
			vy: Math.sin(angle) * own,
			life,
			lifetime: life,
			color,
			shape,
			drag: 2.1,
			gravity,
			hold: 0
		};
	});
}

/** Moves everything forward, mutating the show in place. */
export function stepShow(show: Show, seconds: number, onburst: (big: boolean) => void): void {
	// Capped so a tab that was in the background doesn't have to catch up.
	const dt = Math.min(seconds, 0.05);
	show.time += dt;

	const flying: Rocket[] = [];
	for (const rocket of show.rockets) {
		rocket.trail.push({ x: rocket.x, y: rocket.y });
		if (rocket.trail.length > TRAIL) rocket.trail.shift();
		rocket.vy += GRAVITY * dt;
		rocket.x += rocket.vx * dt;
		rocket.y += rocket.vy * dt;

		if (rocket.vy < -25) {
			flying.push(rocket);
		} else {
			show.sparks.push(...burst(rocket));
			onburst(rocket.dots !== undefined);
		}
	}
	show.rockets = flying;

	for (const spark of show.sparks) {
		if (spark.target && spark.hold > 0) {
			const ease = 1 - Math.exp(-5 * dt);
			spark.hold -= dt;
			spark.x += (spark.target.x - spark.x) * ease;
			spark.y += (spark.target.y - spark.y) * ease;
			continue;
		}
		const slow = Math.exp(-spark.drag * dt);
		spark.life -= dt;
		spark.vx *= slow;
		spark.vy = spark.vy * slow + spark.gravity * dt;
		spark.x += spark.vx * dt;
		spark.y += spark.vy * dt;
	}
	show.sparks = show.sparks.filter(({ life }) => life > 0);
}

/**
 * Draws the show.
 * @param visibility How visible things are at a given height, from 0 to 1.
 */
export function drawShow(
	ctx: CanvasRenderingContext2D,
	show: Show,
	visibility: (y: number) => number,
	dotRadius: number
): void {
	ctx.save();
	ctx.lineCap = 'round';

	ctx.lineWidth = 1.5;
	for (const { x, y, trail, color } of show.rockets) {
		ctx.globalAlpha = visibility(y);
		ctx.strokeStyle = color;
		ctx.beginPath();
		for (const point of trail) ctx.lineTo(point.x, point.y);
		ctx.lineTo(x, y);
		ctx.stroke();
	}

	for (const { x, y, vx, vy, life, lifetime, color, shape, target } of show.sparks) {
		ctx.globalAlpha = Math.min(1, (life / lifetime) * 1.6) * visibility(y);
		ctx.beginPath();
		if (shape === 'line') {
			ctx.strokeStyle = color;
			ctx.moveTo(x, y);
			ctx.lineTo(x - vx * 0.2, y - vy * 0.2);
			ctx.stroke();
		} else {
			ctx.fillStyle = color;
			ctx.arc(x, y, target ? dotRadius : 1.7, 0, Math.PI * 2);
			ctx.fill();
		}
	}
	ctx.restore();
}

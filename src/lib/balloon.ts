import { clamp, visibilityAt, type Extra, type Stage } from './extra';
import type { Point } from './strings';
import { hitsWalker, jump, type Walker } from './walker';

interface Balloon extends Point {
	vx: number;
	vy: number;
	held: boolean;
	/** From 0 to 1 while it is being blown up. */
	size: number;
	age: number;
}

const RED = '#a3261b';
const LIFT = 190;
const DRAG = 1.7;
const POP_TIME = 0.4;
/** Length of the string of a new balloon, and how much it grows. */
const STRING = 30;
const STRING_GROWTH = 34;

/** A balloon for the walker's birthday. */
export function createBalloon(): Extra & { readonly balloon: Balloon | null } {
	let balloon: Balloon | null = null;
	/** Seconds until there is a new one. */
	let wait = 0;
	let pop: (Point & { age: number }) | null = null;

	const handOf = (stage: Stage, walker: Walker) => ({
		x: walker.x + 13 * walker.direction,
		y: stage.strings[0].y + walker.feet - (walker.airborne ? 41 : 29)
	});

	function tether(it: Balloon, hand: Point, seconds: number) {
		const length = STRING + STRING_GROWTH * it.size;
		const [dx, dy] = [it.x - hand.x, it.y - hand.y];
		const distance = Math.hypot(dx, dy);
		if (distance <= length) return;

		const [nx, ny] = [dx / distance, dy / distance];
		it.x = hand.x + nx * length;
		it.y = hand.y + ny * length;
		const outward = Math.max(0, it.vx * nx + it.vy * ny);
		it.vx -= nx * outward + dx * 1.1 * seconds;
		it.vy -= ny * outward;
	}

	return {
		get balloon() {
			return balloon;
		},
		resize(stage, still) {
			const { walker } = stage;
			if (!walker || !(still || balloon?.held)) return;
			const hand = handOf(stage, walker);
			const y = hand.y - STRING - STRING_GROWTH;
			balloon = { x: hand.x + 4, y, vx: 0, vy: 0, held: true, size: 1, age: 0 };
		},
		step(stage, seconds) {
			const { walker } = stage;
			if (pop && (pop.age += seconds) > POP_TIME) pop = null;
			if (!walker) return;

			const hand = handOf(stage, walker);
			if (!balloon) {
				wait -= seconds;
				if (wait > 0) return;
				balloon = { x: hand.x, y: hand.y - 24, vx: 0, vy: 0, held: true, size: 0.05, age: 0 };
			}
			balloon.age += seconds;
			balloon.size = Math.min(1, balloon.size + seconds * 0.9);
			balloon.vx += Math.sin(balloon.age * 1.3) * 14 * seconds;
			balloon.vy -= LIFT * seconds;
			const drag = Math.exp(-DRAG * seconds);
			balloon.vx *= drag;
			balloon.vy *= drag;
			balloon.x += balloon.vx * seconds;
			balloon.y += balloon.vy * seconds;

			if (balloon.held) {
				tether(balloon, hand, seconds);
				// It carries some of his weight, so he comes down slowly.
				if (walker.airborne && walker.velocity > 0) walker.velocity -= 400 * seconds;
			} else if (balloon.y < -70) {
				balloon = null;
				wait = 1.6;
			}
		},
		tap(stage, x, y) {
			const { walker } = stage;
			if (!walker) return false;
			if (balloon && Math.hypot(x - balloon.x, y - balloon.y) < 24) {
				pop = { x: balloon.x, y: balloon.y, age: 0 };
				balloon = null;
				wait = 2.2;
				jump(walker, 150);
				return true;
			}
			if (balloon?.held && hitsWalker(walker, x, stage.strings[0].y - y)) {
				balloon.held = false;
				return true;
			}
			return false;
		},
		draw(ctx, stage) {
			ctx.save();
			if (balloon && stage.walker) {
				const { x, y, vx, age, held } = balloon;
				const loose = { x: x - vx * 0.3 + Math.sin(age * 3) * 4, y: y + 62 };
				ctx.globalAlpha = visibilityAt(stage, x, y);
				drawBalloon(ctx, balloon, held ? handOf(stage, stage.walker) : loose);
			}
			if (pop) drawPop(ctx, pop, pop.age / POP_TIME);
			ctx.restore();
		}
	};
}

function drawBalloon(ctx: CanvasRenderingContext2D, balloon: Balloon, end: Point) {
	const { x, y, vx, size } = balloon;
	const tilt = clamp((x - end.x) * 0.012 + vx * 0.002, -0.5, 0.5);

	ctx.strokeStyle = '#77736a';
	ctx.lineWidth = 0.9;
	ctx.beginPath();
	ctx.moveTo(end.x, end.y);
	ctx.quadraticCurveTo(
		(x + end.x) / 2 - vx * 0.12,
		(y + end.y) / 2 + 12,
		x - Math.sin(tilt) * 20 * size,
		y + 21 * size
	);
	ctx.stroke();

	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(tilt);
	ctx.scale(size, size);
	ctx.fillStyle = RED;
	ctx.beginPath();
	ctx.moveTo(0, 18);
	ctx.bezierCurveTo(-11, 11, -15, 2, -15, -4);
	ctx.bezierCurveTo(-15, -23, 15, -23, 15, -4);
	ctx.bezierCurveTo(15, 2, 11, 11, 0, 18);
	// The knot
	ctx.lineTo(-3, 22);
	ctx.lineTo(3, 22);
	ctx.fill();
	// A shine
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
	ctx.lineWidth = 1.6;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.arc(0, -4, 10, Math.PI * 1.08, Math.PI * 1.42);
	ctx.stroke();
	ctx.restore();
}

/** @param progress From 0 to 1. */
function drawPop(ctx: CanvasRenderingContext2D, { x, y }: Point, progress: number) {
	const from = 12 + progress * 28;
	ctx.strokeStyle = RED;
	ctx.lineWidth = 1.8;
	ctx.lineCap = 'round';
	ctx.globalAlpha = 1 - progress;
	ctx.beginPath();
	for (let i = 0; i < 9; i++) {
		const [dx, dy] = [Math.cos((i / 9) * Math.PI * 2), Math.sin((i / 9) * Math.PI * 2)];
		ctx.moveTo(x + dx * from, y + dy * from);
		ctx.lineTo(x + dx * (from + 9), y + dy * (from + 9));
	}
	ctx.stroke();
}

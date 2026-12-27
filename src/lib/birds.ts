import { between, clamp, visibilityAt, type Extra, type Stage } from './extra';
import type { Point } from './strings';

/** A place on a string. */
interface Perch {
	string: number;
	x: number;
}

interface Flight {
	/** From 0 to 1. */
	progress: number;
	seconds: number;
	from: Point;
	/** Control point of the curve. */
	via: Point;
	to: Perch;
}

export interface Bird extends Point {
	/** The string it sits on. Null until it has arrived. */
	string: number | null;
	size: number;
	facing: 1 | -1;
	flight: Flight | null;
	/** Seconds until it takes off, if it is about to. */
	leavesIn: number | null;
	/** Seconds until it looks around or hops, to show that it is alive. */
	idle: number;
	/** Height of the current hop. */
	hop: number;
}

/** Seconds before the first bird comes, when the strings are quiet again after the opening. */
const FIRST = 2.6;
const PX_PER_BIRD = 150;
const FRIGHT_RADIUS = 110;
/** A string that moves more than this is no place to sit. */
const RESTLESS = 3;
/** How close the walker can get. */
const SHY = 34;

/** Birds that sit on the strings like notes on a staff. */
export function createBirds(): Extra & { birds: Bird[] } {
	const birds: Bird[] = [];

	/** The roomiest out of a few random places. */
	function findPerch({ strings, walker, width }: Stage, not: number | null): Perch {
		const margin = Math.max(24, width * 0.07);
		let best: Perch = { string: 2, x: width / 2 };
		let most = -1;
		for (let i = 0; i < 14; i++) {
			const string = Math.floor(Math.random() * strings.length);
			const x = between(margin, width - margin);
			if (string === not || Math.abs(strings[string].offset) > RESTLESS) continue;

			const others = birds.map((bird) => Math.abs((bird.flight?.to.x ?? bird.x) - x));
			if (string === 0 && walker) others.push(Math.abs(walker.x - x) - 50);
			const room = Math.min(400, ...others);
			if (room > most) {
				most = room;
				best = { string, x };
			}
		}
		return best;
	}

	function takeOff(stage: Stage, bird: Bird, to: Perch, height: number, seconds: number) {
		const y = stage.strings[to.string].y;
		// The curve gets halfway to this point. That keeps the highest point below the text.
		const highest = 2 * (stage.text.bottom + 50) - (bird.y + y) / 2;
		const start = Math.min(bird.y, y);
		const via = {
			x: (bird.x + to.x) / 2 + between(-60, 60),
			y: Math.max(start - height, Math.min(highest, start - 20))
		};
		bird.flight = { progress: 0, seconds, from: { x: bird.x, y: bird.y }, via, to };
		bird.facing = to.x < bird.x ? -1 : 1;
		bird.leavesIn = null;
		bird.hop = 0;
	}

	function sit(stage: Stage, bird: Bird, { string, x }: Perch) {
		bird.flight = null;
		bird.string = string;
		bird.x = x;
		bird.y = stage.heightAt(string, x);
	}

	function fly(stage: Stage, bird: Bird, flight: Flight, seconds: number) {
		const { from, via, to } = flight;
		flight.progress = Math.min(1, flight.progress + seconds / flight.seconds);
		const t = flight.progress ** 2 * (3 - 2 * flight.progress);
		const y = stage.heightAt(to.string, to.x);
		bird.x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * via.x + t ** 2 * to.x;
		bird.y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * via.y + t ** 2 * y;
		if (flight.progress < 1) return;

		sit(stage, bird, to);
		bird.idle = between(2, 7);
		if (Math.abs(stage.strings[to.string].offset) > RESTLESS) {
			takeOff(stage, bird, findPerch(stage, to.string), 60, 0.9);
		}
	}

	function hopOverWalker(stage: Stage, bird: Bird) {
		const { walker, width } = stage;
		if (!walker || bird.string !== 0 || bird.leavesIn !== null) return;
		const ahead = (bird.x - walker.x) * walker.direction;
		if (ahead <= 0 || ahead >= SHY) return;

		const x = clamp(walker.x - walker.direction * between(46, 80), 24, width - 24);
		takeOff(stage, bird, { string: 0, x }, 95, 0.75);
	}

	function resize(stage: Stage, still: boolean) {
		const { width, text, strings } = stage;
		const count = clamp(Math.round(width / PX_PER_BIRD), 4, 9);
		birds.length = Math.min(birds.length, count);
		while (birds.length < count) {
			const i = birds.length;
			const facing = i % 2 ? -1 : 1;
			birds.push({
				x: facing === 1 ? -40 : width + 40,
				// Below the text
				y: between(Math.min(text.bottom + 40, strings[0].y - 20), strings[0].y - 20),
				string: null,
				size: between(0.92, 1.12),
				facing,
				flight: null,
				leavesIn: FIRST + i * 0.35,
				idle: between(2, 6),
				hop: 0
			});
		}
		for (const bird of birds) {
			// A new width gives everyone who is here a new place right away.
			if (still || bird.flight || bird.x > width - 20) {
				if (still || bird.string !== null || bird.flight) {
					bird.leavesIn = null;
					sit(stage, bird, findPerch(stage, null));
				}
			} else if (bird.string !== null) bird.y = stage.heightAt(bird.string, bird.x);
		}
	}

	function step(stage: Stage, seconds: number) {
		for (const bird of birds) {
			if (bird.flight) {
				fly(stage, bird, bird.flight, seconds);
				continue;
			}
			if (bird.leavesIn !== null) {
				bird.leavesIn -= seconds;
				if (bird.leavesIn <= 0) {
					const height = bird.string === null ? 10 : between(110, 260);
					takeOff(stage, bird, findPerch(stage, bird.string), height, between(1.1, 1.7));
					continue;
				}
			}
			if (bird.string === null) continue;

			bird.y = stage.heightAt(bird.string, bird.x);
			bird.idle -= seconds;
			bird.hop = Math.max(0, bird.hop - seconds * 14);
			if (bird.idle < 0) {
				bird.idle = between(2.5, 8);
				if (Math.random() < 0.5) bird.facing = bird.facing === 1 ? -1 : 1;
				else bird.hop = 3;
			}
			hopOverWalker(stage, bird);
		}
	}

	return {
		birds,
		resize,
		step,
		plucked(_, string, x) {
			for (const bird of birds) {
				if (bird.flight || bird.string === null || bird.leavesIn !== null) continue;
				const distance = Math.abs(bird.x - x);
				// Whoever sits close by on another string gets a fright too.
				if (bird.string !== string && distance >= FRIGHT_RADIUS) continue;
				bird.leavesIn = 0.01 + distance / 2600 + Math.random() * 0.08;
			}
		},
		draw(ctx, stage) {
			for (const bird of birds) drawBird(ctx, bird, stage);
		}
	};
}

function drawBird(ctx: CanvasRenderingContext2D, bird: Bird, stage: Stage) {
	const { x, y, flight, facing, hop, size } = bird;
	const oval = (x: number, y: number, rx: number, ry = rx, turn = 0) => {
		ctx.beginPath();
		ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
		ctx.fill();
	};
	const shape = (...points: [number, number][]) => {
		ctx.beginPath();
		for (const [x, y] of points) ctx.lineTo(x, y);
		ctx.fill();
	};

	ctx.save();
	ctx.globalAlpha = visibilityAt(stage, x, y);
	ctx.translate(x, y - hop);
	ctx.scale(facing * size, size);
	ctx.fillStyle = ctx.strokeStyle = stage.ink;
	ctx.lineCap = 'round';
	ctx.lineWidth = 1.1;

	if (flight) ctx.rotate(-0.15);
	else {
		ctx.beginPath();
		for (const leg of [-1, 2]) {
			ctx.moveTo(leg, -3);
			ctx.lineTo(leg + 0.6, 0);
		}
		ctx.stroke();
	}
	// Body, head, beak and tail
	oval(0, -7, 7, 5, -0.38);
	oval(5.2, -12.4, 3.7);
	shape([8.2, -13.6], [12, -12], [8.3, -11]);
	shape([-4, -8], [-13, -2.6], [-11, -0.8], [-3, -3]);
	ctx.fillStyle = stage.paper;
	oval(6.2, -13.2, 0.75);

	if (flight) {
		ctx.fillStyle = stage.ink;
		const flap = 5 + Math.sin(flight.progress * flight.seconds * 26) * 15;
		for (const far of [4, 0]) {
			ctx.beginPath();
			ctx.moveTo(3 + far, -9);
			ctx.quadraticCurveTo(far, -12 - flap, far * 1.6 - 9, -10 - flap * 1.3);
			ctx.quadraticCurveTo(far - 5, -7 - flap * 0.4, far - 4, -7);
			ctx.fill();
		}
	}
	ctx.restore();
}

import { between, clamp, visibilityAt, type Extra, type Stage } from './extra';
import type { Point } from './strings';

export interface Leaf extends Point {
	vx: number;
	vy: number;
	rotation: number;
	spin: number;
	/** Angles of the tumbling and of the swinging from side to side. */
	tumble: number;
	swing: number;
	size: number;
	color: string;
	toothed: boolean;
	/** Lies on the top string. */
	resting: boolean;
	/** Seconds in which it can't land, just after it was thrown off. */
	loose: number;
}

const COLORS = ['#a4532a', '#c08a2b', '#7d3f22', '#8a7a3a'];
const PX_PER_LEAF = 85;
const WIND_RADIUS = 90;
/** Slower pointers don't make any wind, in px/s. */
const CALM = 120;
const PLUCK_REACH = 420;

/** Leaves that tumble down and stay behind on the top string. */
export function createLeaves(): Extra & { leaves: Leaf[] } {
	const leaves: Leaf[] = [];
	let lastWidth = 0;

	function fallFrom(width: number, y: number): Leaf {
		return {
			x: between(0, width),
			y,
			vx: 0,
			vy: 26,
			rotation: between(0, 6),
			spin: 0,
			tumble: between(0, 6),
			swing: between(0, 6),
			size: between(0.85, 1.35),
			color: COLORS[Math.floor(Math.random() * COLORS.length)],
			toothed: Math.random() < 0.4,
			resting: false,
			loose: 0
		};
	}

	/** Leaves lie flat, one way or the other. */
	function lie(leaf: Leaf) {
		leaf.resting = true;
		leaf.rotation = Math.round(leaf.rotation / Math.PI) * Math.PI + between(-0.35, 0.35);
	}

	function throwOff(leaf: Leaf, vx: number, vy: number) {
		Object.assign(leaf, { resting: false, loose: 0.45, vx, vy, spin: between(-7, 7) });
	}

	function fall(leaf: Leaf, seconds: number) {
		leaf.loose -= seconds;
		leaf.swing += seconds * 1.9;
		leaf.tumble += seconds * 1.6;
		const sideways = Math.sin(leaf.swing) * 42;
		const down = 30 + Math.abs(Math.cos(leaf.swing)) * 22;
		leaf.vx += (sideways - leaf.vx) * (1 - Math.exp(-1.6 * seconds));
		leaf.vy += (down - leaf.vy) * (1 - Math.exp(-2.2 * seconds));
		leaf.spin *= Math.exp(-1.2 * seconds);
		// It tilts along with the swinging.
		leaf.rotation += (leaf.spin + Math.cos(leaf.swing) * 0.9) * seconds;
		leaf.x += leaf.vx * seconds;
		leaf.y += leaf.vy * seconds;
	}

	return {
		leaves,
		resize(stage) {
			const { width, strings, text } = stage;
			const count = clamp(Math.round(width / PX_PER_LEAF), 7, 16);
			if (lastWidth) for (const leaf of leaves) leaf.x *= width / lastWidth;
			lastWidth = width;

			leaves.length = Math.min(leaves.length, count);
			while (leaves.length < count) {
				const i = leaves.length;
				const leaf = fallFrom(width, between(text.top * 0.3, strings[0].y - 40));
				if (i % 2) {
					leaf.x = width * (0.12 + (0.8 * i) / count) + between(-20, 20);
					lie(leaf);
				}
				leaves.push(leaf);
			}
			for (const leaf of leaves) if (leaf.resting) leaf.y = stage.heightAt(0, leaf.x);
		},
		step(stage, seconds) {
			const { walker, width, height } = stage;
			for (const leaf of leaves) {
				if (leaf.resting) {
					leaf.y = stage.heightAt(0, leaf.x);
					if (!walker || walker.airborne) continue;
					const ahead = (leaf.x - walker.x) * walker.direction;
					if (ahead > 0 && ahead < 15) {
						throwOff(leaf, walker.direction * between(70, 130), between(-170, -110));
					}
					continue;
				}

				const fromY = leaf.y;
				fall(leaf, seconds);
				const ground = stage.heightAt(0, leaf.x);
				const passes = leaf.loose <= 0 && fromY < ground && leaf.y >= ground;
				const free = !walker || Math.abs(leaf.x - walker.x) > 24;
				if (passes && free && leaf.x > 0 && leaf.x < width && Math.random() < 0.6) {
					lie(leaf);
					leaf.y = ground;
				} else if (leaf.y > height + 20 || leaf.x < -40 || leaf.x > width + 40) {
					Object.assign(leaf, fallFrom(width, between(-160, -20)));
				}
			}
		},
		plucked(_, string, x) {
			if (string !== 0) return;
			for (const leaf of leaves) {
				const force = Math.exp(-(((leaf.x - x) / PLUCK_REACH) ** 2));
				if (leaf.resting && force > 0.15) {
					throwOff(leaf, between(-60, 60), -between(90, 210) * force - 40);
				}
			}
		},
		wind(_, { x, y, vx, vy }) {
			if (Math.hypot(vx, vy) < CALM) return;
			for (const leaf of leaves) {
				const distance = Math.hypot(leaf.x - x, leaf.y - y);
				if (distance > WIND_RADIUS) continue;
				const force = (1 - distance / WIND_RADIUS) * 0.5;
				if (leaf.resting) {
					throwOff(leaf, vx * force * 0.7, Math.min(-50, vy * force * 0.5) - 30);
				} else {
					leaf.vx += vx * force * 0.4;
					leaf.vy += vy * force * 0.4;
					leaf.spin += between(-2, 2);
				}
			}
		},
		draw(ctx, stage) {
			for (const leaf of leaves) drawLeaf(ctx, leaf, stage);
		}
	};
}

/** Points and notches of a toothed leaf. */
const TEETH = [
	[-6, -6],
	[-3, -4],
	[-1, -9],
	[1, -5],
	[6, -7],
	[6, -3],
	[11, 0],
	[6, 3],
	[6, 7],
	[1, 5],
	[-1, 9],
	[-3, 4],
	[-6, 6],
	[-8, 0]
];

function drawLeaf(ctx: CanvasRenderingContext2D, leaf: Leaf, stage: Stage) {
	const { x, y, color, resting, rotation, size, toothed, tumble } = leaf;
	ctx.save();
	ctx.globalAlpha = visibilityAt(stage, x, y);
	ctx.translate(x, y - (resting ? 3 : 0));
	ctx.rotate(rotation);
	ctx.scale(size, size * (resting ? 0.62 : 0.35 + 0.65 * Math.abs(Math.cos(tumble))));

	ctx.fillStyle = color;
	ctx.beginPath();
	if (toothed) {
		ctx.moveTo(-8, 0);
		for (const [x, y] of TEETH) ctx.lineTo(x, y);
	} else {
		ctx.moveTo(-9, 0);
		ctx.bezierCurveTo(-4, -8, 5, -7, 10, 0);
		ctx.bezierCurveTo(5, 7, -4, 8, -9, 0);
	}
	ctx.fill();

	// Midrib and stem
	ctx.strokeStyle = stage.paper;
	ctx.lineWidth = 0.8;
	ctx.beginPath();
	ctx.moveTo(-8, 0);
	ctx.lineTo(7, 0);
	ctx.stroke();
	ctx.strokeStyle = color;
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(-8, 0);
	ctx.quadraticCurveTo(-12, 1, -14, 3);
	ctx.stroke();
	ctx.restore();
}

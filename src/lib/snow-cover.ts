/** Snow lying on a string, and the snow that is falling off it. */
export interface SnowCover {
	/** Thickness of the layer in px, one value per cell. */
	heights: number[];
	crumbs: Crumb[];
	/** How far the string hangs down under the snow, halfway along. */
	dip: number;
}

interface Crumb {
	x: number;
	y: number;
	vx: number;
	vy: number;
	radius: number;
	/** Seconds left; fades out in the last one. */
	life: number;
}

/** Height of the string at a given x, in canvas pixels. */
type Ground = (x: number) => number;

const CELL = 5;
const MAX_HEIGHT = 14;
/** What stays behind where someone walked or brushed. */
const REST = 1;
const SPREAD = 5;
const GROWTH = 5.5;
const GRAVITY = 190;

export function createCover(width: number, snowed: boolean): SnowCover {
	const heights = Array.from({ length: Math.ceil(width / CELL) + 1 }, (_, i) =>
		snowed ? 6 + 2.6 * Math.sin(i / 11) + 1.5 * Math.sin(i / 4.3) + 0.6 * Math.sin(i / 1.9) : 0
	);
	return { heights, crumbs: [], dip: targetDip(heights) };
}

function targetDip(heights: number[]): number {
	const average = heights.reduce((sum, height) => sum + height, 0) / heights.length;
	return Math.min(average * 1.2, 10);
}

/** How far the snow pulls the string down at a given x. */
export function dipAt(cover: SnowCover, x: number, width: number): number {
	const t = Math.min(Math.max(x / width, 0), 1);
	return cover.dip * 4 * t * (1 - t);
}

/** Lets a flake land. Returns false if it falls past, because there is no room for it. */
export function land(cover: SnowCover, x: number, radius: number): boolean {
	const cell = Math.round(x / CELL);
	const { heights } = cover;
	if (heights[cell] === undefined || heights[cell] >= MAX_HEIGHT) return false;

	for (let i = 1 - SPREAD; i < SPREAD; i++) {
		if (heights[cell + i] === undefined) continue;
		heights[cell + i] += (radius * GROWTH * (SPREAD - Math.abs(i))) / SPREAD ** 2;
	}
	return true;
}

/** Takes snow off one cell and lets it tumble down. */
function drop(cover: SnowCover, cell: number, amount: number, ground: Ground, push: number): void {
	if (!(amount > 0)) return;
	cover.heights[cell] -= amount;

	// Small amounts add up to a whole crumb now and then.
	const count = Math.floor(amount + Math.random());
	for (let i = 0; i < count; i++) {
		cover.crumbs.push({
			x: (cell + Math.random()) * CELL,
			y: ground(cell * CELL) - Math.random() * 3,
			vx: push + (Math.random() - 0.5) * 26,
			vy: -Math.random() * 28,
			radius: 0.8 + Math.random() * 1.5,
			life: 2.4
		});
	}
}

/** Clears the snow under someone's feet. */
export function tread(
	cover: SnowCover,
	x: number,
	seconds: number,
	direction: number,
	ground: Ground
): void {
	const cell = Math.round(x / CELL);
	for (let i = cell - 2; i <= cell + 2; i++) {
		const loose = cover.heights[i] - REST;
		drop(cover, i, Math.min(loose, seconds * 45), ground, direction * 14);
	}
}

/** Sweeps the snow off between two points, along with the movement. */
export function brush(cover: SnowCover, fromX: number, toX: number, ground: Ground): void {
	const first = Math.max(0, Math.floor((Math.min(fromX, toX) - 10) / CELL));
	const last = Math.min(cover.heights.length - 1, Math.ceil((Math.max(fromX, toX) + 10) / CELL));
	const push = Math.max(-60, Math.min(60, (toX - fromX) * 3));

	for (let i = first; i <= last; i++) {
		drop(cover, i, (cover.heights[i] - REST) * 0.7, ground, push);
	}
}

/**
 * Throws snow up from around the spot where the string is hit.
 * @param strength From 0 to 1.
 * @param reach Distance in px over which the effect fades.
 */
export function shake(
	cover: SnowCover,
	x: number,
	strength: number,
	ground: Ground,
	reach = 420
): void {
	cover.heights.forEach((height, i) => {
		const near = strength * Math.exp(-(((i * CELL - x) / reach) ** 2));
		const loss = height * near * 0.95;
		cover.heights[i] -= loss;
		if (loss < 0.5) return;

		for (let n = 0; n < 2; n++) {
			cover.crumbs.push({
				x: (i + Math.random()) * CELL,
				y: ground(i * CELL) - height * Math.random(),
				vx: (Math.random() - 0.5) * 70,
				vy: -30 - Math.random() * 150 * near,
				radius: 0.7 + Math.random() * 1.3,
				life: 2.4
			});
		}
	});
}

/** Moves the falling snow, mutating the cover in place. */
export function stepCover(cover: SnowCover, seconds: number, bottom: number): void {
	// Capped so a tab that was in the background doesn't have to catch up.
	const dt = Math.min(seconds, 0.05);
	// Eases, so the string rises calmly after losing its snow.
	cover.dip += (targetDip(cover.heights) - cover.dip) * (1 - Math.exp(-5 * dt));

	for (const crumb of cover.crumbs) {
		crumb.vy += GRAVITY * dt;
		crumb.vx *= Math.exp(-dt);
		crumb.x += crumb.vx * dt;
		crumb.y += crumb.vy * dt;
		crumb.life -= dt;
	}
	cover.crumbs = cover.crumbs.filter(({ life, y }) => life > 0 && y < bottom);
}

/** Draws the layer in the current fill color, with its outline in the current stroke color. */
export function drawCover(ctx: CanvasRenderingContext2D, cover: SnowCover, ground: Ground): void {
	const { heights } = cover;
	const outline = new Path2D();
	heights.forEach((height, i) => outline.lineTo(i * CELL, ground(i * CELL) - height));

	const layer = new Path2D(outline);
	for (let i = heights.length - 1; i >= 0; i--) layer.lineTo(i * CELL, ground(i * CELL));
	ctx.fill(layer);
	ctx.lineWidth = 0.8;
	ctx.stroke(outline);
}

/** Draws the falling snow in the current fill color. */
export function drawCrumbs(ctx: CanvasRenderingContext2D, cover: SnowCover): void {
	ctx.save();
	for (const { x, y, radius, life } of cover.crumbs) {
		ctx.globalAlpha = Math.min(1, life) * 0.6;
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

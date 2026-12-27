export interface GuitarString {
	/** Resting height in px. */
	y: number;
	/** Where along the string it bends, and how far, in px. */
	bendX: number;
	offset: number;
	velocity: number;
	/** The pointer is pulling the string along. */
	held: boolean;
	/** Vibrations per second. */
	frequency: number;
	thickness: number;
}

export interface Point {
	x: number;
	y: number;
}

/** How far a string can be pulled before it slips off the pointer. */
export const MAX_BEND = 22;

const COUNT = 5;
const SPACING = 16;
const CENTER = 0.8;
const DAMPING = 1.8;
const SUBSTEP = 1 / 240;

export function createString(
	width: number,
	y: number,
	frequency: number,
	thickness: number
): GuitarString {
	return {
		// Half pixels keep a one-pixel line sharp.
		y: Math.round(y) + 0.5,
		bendX: width / 2,
		offset: 0,
		velocity: 0,
		held: false,
		frequency,
		thickness
	};
}

export function drawString(ctx: CanvasRenderingContext2D, string: GuitarString, width: number) {
	ctx.lineWidth = string.thickness;
	ctx.beginPath();
	ctx.moveTo(0, string.y);
	ctx.quadraticCurveTo(string.bendX, string.y + string.offset * 2, width, string.y);
	ctx.stroke();
}

/** How far the string is from its resting height at a given x, following the curve it is drawn with. */
export function offsetAt(string: GuitarString, x: number, width: number): number {
	const { bendX, offset } = string;
	const at = Math.min(Math.max(x, 0), width);
	const a = width - 2 * bendX;
	const t = Math.abs(a) < 0.001 ? at / width : (Math.sqrt(bendX ** 2 + a * at) - bendX) / a;
	return 4 * t * (1 - t) * offset;
}

/** How much of a weight's pull reaches a given x: 1 at the weight itself, 0 at both ends. */
export function pullAt(x: number, weightX: number, width: number): number {
	const at = Math.min(Math.max(weightX, 1), width - 1);
	return x < at ? x / at : (width - x) / (width - at);
}

/**
 * Draws a line that has the given height at every x.
 * @param corner Where the line has a sharp bend, so it is drawn exactly there.
 */
export function drawLine(
	ctx: CanvasRenderingContext2D,
	heightAt: (x: number) => number,
	width: number,
	spacing: number,
	corner = 0
) {
	const points = new Set([Math.min(Math.max(corner, 0), width), width]);
	for (let x = 0; x < width; x += spacing) points.add(x);

	ctx.beginPath();
	for (const x of [...points].sort((a, b) => a - b)) ctx.lineTo(x, heightAt(x));
	ctx.stroke();
}

/** Five strings in the lower part of the area, spaced like a staff. Lower strings are thicker. */
export function createStrings(width: number, height: number): GuitarString[] {
	return Array.from({ length: COUNT }, (_, i) =>
		createString(
			width,
			height * CENTER + (i - (COUNT - 1) / 2) * SPACING,
			5 - i * 0.45,
			0.8 + i * 0.15
		)
	);
}

/** The string closest to a height, if it is near enough to be meant by a tap. */
export function stringAt(strings: GuitarString[], y: number): GuitarString | undefined {
	const distance = (string: GuitarString) => Math.abs(string.y - y);
	const [nearest] = [...strings].sort((a, b) => distance(a) - distance(b));
	return nearest && distance(nearest) <= SPACING ? nearest : undefined;
}

export function pluck(string: GuitarString, x: number, offset: number): void {
	string.held = false;
	string.bendX = x;
	string.offset = offset;
	string.velocity = 0;
}

/** Pulls along every string the pointer crosses, and lets go of those pulled too far. */
export function movePointer(strings: GuitarString[], from: Point | null, to: Point): void {
	for (const string of strings) {
		const crossed = from !== null && from.y < string.y !== to.y < string.y;
		if (!string.held && !crossed) continue;

		const pull = to.y - string.y;
		if (Math.abs(pull) > MAX_BEND) {
			pluck(string, to.x, Math.sign(pull) * MAX_BEND);
		} else {
			string.held = true;
			string.bendX = to.x;
			string.offset = pull;
			string.velocity = 0;
		}
	}
}

export function releaseStrings(strings: GuitarString[]): void {
	for (const string of strings) string.held = false;
}

/** Lets loose strings vibrate as damped springs, mutating them in place. */
export function stepStrings(strings: GuitarString[], seconds: number): void {
	// Capped so a tab that was in the background doesn't have to catch up.
	const steps = Math.ceil(Math.min(seconds, 0.05) / SUBSTEP);

	for (const string of strings) {
		if (string.held) continue;
		const stiffness = (2 * Math.PI * string.frequency) ** 2;

		for (let i = 0; i < steps; i++) {
			string.velocity -= (stiffness * string.offset + 2 * DAMPING * string.velocity) * SUBSTEP;
			string.offset += string.velocity * SUBSTEP;
		}
		if (Math.abs(string.offset) < 0.02 && Math.abs(string.velocity) < 0.5) {
			string.offset = 0;
			string.velocity = 0;
		}
	}
}

import { createWalker, jump, stepWalker, WEIGHT, type Walker } from './walker';

/** The left and the right peg. */
export type Side = 0 | 1;
export type Peg = 'on' | 'off' | 'fixing';

const SIDES = [0, 1] as const;

/** A value that is pulled back to a target. Heights are in px, down is positive. */
interface Spring {
	value: number;
	velocity: number;
}

export interface FallenPeg {
	x: number;
	y: number;
	velocityX: number;
	velocityY: number;
	rotation: number;
	age: number;
}

export interface Layout {
	/** Width of the whole line. */
	width: number;
	/** Where the picture starts, and how wide it is. */
	left: number;
	pictureWidth: number;
	/** How far the picture can drop before it lands on the title. */
	floor: number;
}

/** A picture on a washing line, with a walker who hangs it back up. */
export interface Clothesline extends Layout {
	pegs: [Peg, Peg];
	/** How far the picture hangs below its place at each peg. */
	corners: [Spring, Spring];
	/** Height of the string at each peg. */
	strings: [Spring, Spring];
	/** Sideways distance of the picture. */
	shift: Spring;
	/** How far someone is pulling the picture sideways. */
	pulled: number | null;
	fallen: FallenPeg[];
	walker: Walker;
	job: 'sit' | 'fetch' | 'fix' | 'return';
	/** Seconds until the walker continues. */
	timer: number;
}

/** Bend of the string under one side of the picture. */
export const SAG = 12;
/** Seconds until a fallen peg has faded away. */
export const PEG_LIFE = 0.9;

const PEG_PLACES = [0.1, 0.9] as const;
const GRAVITY = 900;
const SUBSTEP = 1 / 240;
/** The walker makes a smaller dent close to a point where the string is held. */
const DENT_ROOM = 60;
const FIX_TIME = 0.8;
/** The peg stays visible beside the walker. */
const REACH = 11;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const spring = (value = 0): Spring => ({ value, velocity: 0 });

export function createClothesline(): Clothesline {
	return {
		width: 0,
		left: 0,
		pictureWidth: 0,
		floor: 0,
		pegs: ['on', 'on'],
		corners: [spring(), spring()],
		strings: [spring(SAG), spring(SAG)],
		shift: spring(),
		pulled: null,
		fallen: [],
		walker: createWalker(0),
		job: 'sit',
		timer: 0
	};
}

/** Beside the picture, or on top of it when the picture leaves no room. */
function seat({ width, left, pictureWidth }: Clothesline): number {
	const room = width - left - pictureWidth;
	return room > 110 ? width - room * 0.4 : left + pictureWidth * 0.66;
}

/** Hangs the picture in the given space. Also works in the middle of a repair. */
export function hang(line: Clothesline, layout: Layout): void {
	const scale = line.width ? layout.width / line.width : 1;
	Object.assign(line, layout);
	line.walker.x = line.job === 'sit' ? seat(line) : line.walker.x * scale;
}

/** Position, relative to the resting string, of the point where a peg holds it. */
export function pegPosition(line: Clothesline, side: Side): { x: number; y: number } {
	return {
		x: line.left + line.pictureWidth * PEG_PLACES[side] + line.shift.value,
		y: line.strings[side].value
	};
}

/** Height of the string at x without the walker, and the distance to where it is held. */
function bareLine(line: Clothesline, x: number): { height: number; room: number } {
	const [a, b] = SIDES.map((side) => pegPosition(line, side));
	const points = [{ x: 0, y: 0 }, a, b, { x: line.width, y: 0 }];
	const i = Math.max(
		points.findIndex((point) => x <= point.x),
		1
	);
	const [from, to] = [points[i - 1], points[i]];
	const along = clamp((x - from.x) / (to.x - from.x || 1), 0, 1);

	const held = [0, line.width];
	for (const side of SIDES) if (line.pegs[side] !== 'off') held.push(side ? b.x : a.x);
	return {
		height: from.y + (to.y - from.y) * along,
		room: Math.min(...held.map((place) => Math.abs(x - place)))
	};
}

/** Height of the string under the walker. */
function dentHeight(line: Clothesline): number {
	const { height, room } = bareLine(line, line.walker.x);
	return height + line.walker.sag * Math.min(room / DENT_ROOM, 1);
}

/** Height of the walker's feet, or of its seat. */
export function walkerHeight(line: Clothesline): number {
	return line.walker.airborne ? line.walker.feet : dentHeight(line);
}

/** The corners of the string from left to right. In between it is straight. */
export function linePoints(line: Clothesline): { x: number; y: number }[] {
	const points = [
		{ x: 0, y: 0 },
		pegPosition(line, 0),
		pegPosition(line, 1),
		{ x: line.walker.x, y: dentHeight(line) },
		{ x: line.width, y: 0 }
	];
	return points.sort((a, b) => a.x - b.x);
}

/** How far the picture is from its place. The picture turns around the middle of its top edge. */
export function picturePlacement(line: Clothesline): { x: number; y: number; angle: number } {
	const [left, right] = line.corners.map((corner) => corner.value);
	const span = line.pictureWidth * (PEG_PLACES[1] - PEG_PLACES[0]);
	return {
		x: line.shift.value,
		y: (left + right) / 2,
		angle: span ? Math.atan2(right - left, span) : 0
	};
}

/** The peg at a point, with some room for fingers. */
export function pegAt(line: Clothesline, x: number, y: number): Side | null {
	for (const side of SIDES) {
		const peg = pegPosition(line, side);
		if (line.pegs[side] === 'on' && Math.hypot(x - peg.x, y - peg.y - 2) < 20) return side;
	}
	return null;
}

/** Makes a peg shoot loose. Returns false when it already was. */
export function popPeg(line: Clothesline, side: Side): boolean {
	if (line.pegs[side] !== 'on') return false;

	const peg = pegPosition(line, side);
	line.fallen.push({
		...peg,
		velocityX: side ? 70 : -70,
		velocityY: -230,
		rotation: 0,
		age: 0
	});
	line.pegs[side] = 'off';
	line.pulled = null;
	// Freed from the weight, the string springs up.
	line.strings[side].velocity = -260;

	if (line.job === 'sit') {
		jump(line.walker, 150);
		line.timer = 0.55;
	}
	// Someone who is busy with the other peg finishes that first.
	if (line.job !== 'fix') line.job = 'fetch';
	return true;
}

/** Pulls the picture sideways. Returns true when that was too much for a peg. */
export function pull(line: Clothesline, distance: number): boolean {
	if (Math.abs(distance) <= Math.min(130, line.width * 0.24)) {
		line.pulled = distance;
		return false;
	}
	// The peg on the far side takes the strain.
	const side = distance > 0 ? 0 : 1;
	return popPeg(line, side) || popPeg(line, side ? 0 : 1);
}

export function letGo(line: Clothesline): void {
	line.pulled = null;
}

function move(s: Spring, target: number, stiffness: number, damping: number, dt: number): void {
	s.velocity += (stiffness * (target - s.value) - damping * s.velocity) * dt;
	s.value += s.velocity * dt;
}

function movePicture(line: Clothesline, dt: number): void {
	const { corners, floor, pegs, pulled, shift } = line;

	if (pulled === null) move(shift, 0, 110, 4, dt);
	else move(shift, clamp(pulled * 0.28, -34, 34), 324, 36, dt);
	// The bottom goes along with the hand, so the picture turns the other way at the top.
	const tilt = clamp((pulled ?? 0) * 0.13, -16, 16);

	for (const side of SIDES) {
		const corner = corners[side];
		if (pegs[side] === 'fixing') move(corner, 0, 121, 22, dt);
		else if (pegs[side] === 'on') {
			if (pulled === null) move(corner, 0, 90, 2.6, dt);
			else move(corner, side ? -tilt : tilt, 324, 36, dt);
		} else {
			if (pegs[side ? 0 : 1] === 'off') {
				corner.velocity += GRAVITY * dt;
				corner.value += corner.velocity * dt;
			} else move(corner, floor * 0.85, 40, 2.6, dt);
			// It knocks on the title, but never falls through it.
			if (corner.value > floor) {
				corner.value = floor;
				corner.velocity *= corner.velocity > 40 ? -0.3 : 0;
			}
		}
	}
}

function moveString(line: Clothesline, dt: number): void {
	for (const side of SIDES) {
		const string = line.strings[side];
		if (line.pegs[side] === 'on') {
			string.velocity = line.corners[side].velocity;
			string.value = SAG + line.corners[side].value;
		} else if (line.pegs[side] === 'fixing') move(string, SAG, 121, 22, dt);
		else {
			// Straight between the peg that is left and the edge.
			const other = side ? 0 : 1;
			const peg = pegPosition(line, other);
			const edge = side ? line.width : 0;
			const along = (pegPosition(line, side).x - edge) / (peg.x - edge || 1);
			move(string, line.pegs[other] === 'off' ? 0 : peg.y * along, 630, 7, dt);
		}
	}
}

/** Stops movements that are too small to see, so the picture ends exactly in its place. */
function settle(line: Clothesline): void {
	const { corners, pulled, shift, walker } = line;
	const springs = corners.filter((_, side) => line.pegs[side] === 'on').concat(shift);
	for (const s of springs) {
		if (pulled === null && Math.abs(s.value) < 0.05 && Math.abs(s.velocity) < 0.5) {
			s.value = s.velocity = 0;
		}
	}
	if (Math.abs(walker.sag - WEIGHT) < 0.02 && Math.abs(walker.sagVelocity) < 0.2) {
		walker.sag = WEIGHT;
		walker.sagVelocity = 0;
	}
}

/** The nearest peg that is off, or null when both are in place. */
function nearestGap(line: Clothesline): Side | null {
	const distance = (side: Side) => Math.abs(pegPosition(line, side).x - line.walker.x);
	const gaps = SIDES.filter((side) => line.pegs[side] === 'off');
	return gaps.sort((a, b) => distance(a) - distance(b))[0] ?? null;
}

function work(line: Clothesline, seconds: number): void {
	const { pegs, walker } = line;
	// The walker never wanders off by itself here.
	walker.pause = Infinity;
	stepWalker(walker, line.width, bareLine(line, walker.x).height, seconds);

	if (line.job === 'sit' || walker.airborne) return;
	if (line.timer > 0) {
		line.timer -= seconds;
		return;
	}

	if (line.job === 'fix') {
		for (const side of SIDES) if (pegs[side] === 'fixing') pegs[side] = 'on';
		line.job = nearestGap(line) === null ? 'return' : 'fetch';
		line.timer = 0.35;
		return;
	}

	const gap = line.job === 'fetch' ? nearestGap(line) : null;
	const goal = gap === null ? seat(line) : pegPosition(line, gap).x + (gap ? REACH : -REACH);
	const speed = gap === null ? Math.max(120, line.width * 0.14) : Math.max(190, line.width * 0.3);
	const distance = goal - walker.x;

	if (Math.abs(distance) > speed * seconds) {
		walker.direction = distance < 0 ? -1 : 1;
		walker.x += walker.direction * speed * seconds;
		walker.stride += speed * 0.075 * seconds;
		walker.pause = 0;
		return;
	}

	walker.x = goal;
	if (gap === null) line.job = 'sit';
	else {
		pegs[gap] = 'fixing';
		walker.direction = gap ? -1 : 1;
		line.job = 'fix';
		line.timer = FIX_TIME;
	}
}

/** Moves the line forward, mutating it in place. */
export function stepClothesline(line: Clothesline, seconds: number): void {
	// Capped so a tab that was in the background doesn't have to catch up.
	const elapsed = Math.min(seconds, 0.05);
	const steps = Math.ceil(elapsed / SUBSTEP);
	for (let i = 0; i < steps; i++) {
		movePicture(line, elapsed / steps);
		moveString(line, elapsed / steps);
	}
	settle(line);

	for (const peg of line.fallen) {
		peg.velocityY += GRAVITY * elapsed;
		peg.x += peg.velocityX * elapsed;
		peg.y += peg.velocityY * elapsed;
		peg.rotation += (peg.velocityX > 0 ? 9 : -9) * elapsed;
		peg.age += elapsed;
	}
	line.fallen = line.fallen.filter((peg) => peg.age < PEG_LIFE);

	work(line, elapsed);
}

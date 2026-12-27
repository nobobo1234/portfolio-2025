import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	createClothesline,
	hang,
	letGo,
	linePoints,
	pegAt,
	pegPosition,
	picturePlacement,
	popPeg,
	pull,
	stepClothesline,
	type Clothesline
} from './clothesline';

const LAYOUT = { width: 1440, left: 224, pictureWidth: 992, floor: 72 };
const PHONE = { width: 390, left: 24, pictureWidth: 342, floor: 58 };

function create(layout = LAYOUT): Clothesline {
	const line = createClothesline();
	hang(line, layout);
	return line;
}

function run(line: Clothesline, seconds: number, each: () => void = () => {}) {
	for (let i = 0; i < seconds * 60; i++) {
		stepClothesline(line, 1 / 60);
		each();
	}
}

const still = { x: 0, y: 0, angle: 0 };

test('hangs still until someone touches it', () => {
	const line = create();
	const seat = line.walker.x;
	run(line, 20);
	assert.deepEqual(picturePlacement(line), still);
	assert.equal(line.walker.x, seat);
	assert.equal(line.job, 'sit');
});

test('bends under the picture and is straight at the edges', () => {
	const line = create();
	const points = linePoints(line);
	assert.deepEqual(points[0], { x: 0, y: 0 });
	assert.deepEqual(points.at(-1), { x: 1440, y: 0 });
	for (const { y } of points.slice(1, -1)) assert.ok(y > 8);
	assert.ok(pegPosition(line, 0).y > 8);
});

test('swings after a pull and comes to rest exactly where it hung', () => {
	const line = create();
	pull(line, 80);
	run(line, 0.5);
	assert.ok(picturePlacement(line).x > 10);
	assert.ok(picturePlacement(line).angle < 0, 'the bottom goes along with the hand');

	letGo(line);
	let furthest = 0;
	run(line, 0.6, () => (furthest = Math.min(furthest, picturePlacement(line).x)));
	assert.ok(furthest < -5, 'swings past the middle');

	run(line, 8);
	assert.deepEqual(picturePlacement(line), still);
	assert.deepEqual(line.pegs, ['on', 'on']);
});

test('a click without pulling does nothing', () => {
	const line = create();
	pull(line, 0);
	run(line, 0.1);
	letGo(line);
	run(line, 0.1);
	assert.deepEqual(picturePlacement(line), still);
});

test('a peg comes off when the pull is too hard', () => {
	const line = create();
	pull(line, 400);
	assert.deepEqual(line.pegs, ['off', 'on']);
	assert.equal(line.pulled, null, 'the picture slips out of the hand');

	const other = create();
	pull(other, -400);
	assert.deepEqual(other.pegs, ['on', 'off']);
});

test('needs a smaller pull on a phone', () => {
	const line = create(PHONE);
	pull(line, 110);
	assert.deepEqual(line.pegs, ['off', 'on']);
});

test('hangs crooked from the other peg', () => {
	for (const side of [0, 1] as const) {
		const line = create();
		assert.ok(popPeg(line, side));
		run(line, 0.9);
		const { angle } = picturePlacement(line);
		assert.ok(side ? angle > 0.04 : angle < -0.04);
		assert.ok(Math.abs(line.corners[side ? 0 : 1].value) < 8, 'the other corner stays up');
	}
});

test('the walker brings a new peg, hangs it straight and sits down again', () => {
	for (const layout of [LAYOUT, PHONE]) {
		for (const side of [0, 1] as const) {
			const line = create(layout);
			const seat = line.walker.x;
			popPeg(line, side);
			const jobs = new Set<string>();
			run(line, 25, () => jobs.add(line.job));
			assert.deepEqual([...jobs], ['fetch', 'fix', 'return', 'sit']);
			assert.deepEqual(line.pegs, ['on', 'on']);
			assert.deepEqual(picturePlacement(line), still);
			assert.equal(line.walker.x, seat);
			assert.equal(line.fallen.length, 0);
		}
	}
});

test('with both pegs off the picture lands on the title and gets hung up again', () => {
	const line = create();
	popPeg(line, 0);
	run(line, 0.2);
	assert.ok(popPeg(line, 1));
	let lowest = 0;
	run(line, 1.2, () => (lowest = Math.max(lowest, line.corners[0].value, line.corners[1].value)));
	assert.ok(lowest <= LAYOUT.floor);
	assert.ok(line.corners[1].value > LAYOUT.floor * 0.6);

	run(line, 25);
	assert.deepEqual(line.pegs, ['on', 'on']);
	assert.deepEqual(picturePlacement(line), still);
	assert.equal(line.job, 'sit');
});

test('a peg that comes off during a repair gets its turn', () => {
	const line = create();
	popPeg(line, 0);
	while (line.job !== 'fix') run(line, 1 / 60);
	assert.ok(popPeg(line, 1));
	assert.equal(line.job, 'fix', 'finishes what it was doing');
	run(line, 25);
	assert.deepEqual(line.pegs, ['on', 'on']);
	assert.deepEqual(picturePlacement(line), still);
});

test('turns back when a peg comes off on the way to the seat', () => {
	const line = create();
	popPeg(line, 0);
	while (line.job !== 'return') run(line, 1 / 60);
	run(line, 1);
	popPeg(line, 1);
	assert.equal(line.job, 'fetch');
	run(line, 25);
	assert.deepEqual(line.pegs, ['on', 'on']);
	assert.equal(line.job, 'sit');
});

test('a peg that is off cannot come off again', () => {
	const line = create();
	popPeg(line, 0);
	assert.equal(popPeg(line, 0), false);
	assert.equal(line.fallen.length, 1);
});

test('survives endless teasing', () => {
	const line = create(PHONE);
	for (let i = 0; i < 400; i++) {
		if (i % 3) pull(line, i % 2 ? 200 : -200);
		else popPeg(line, i % 2 ? 1 : 0);
		run(line, 0.15);
		for (const corner of line.corners) {
			assert.ok(Number.isFinite(corner.value));
			assert.ok(corner.value <= PHONE.floor && corner.value > -60);
		}
	}
	letGo(line);
	run(line, 30);
	assert.deepEqual(picturePlacement(line), still);
});

test('finds the peg under a finger', () => {
	const line = create();
	const peg = pegPosition(line, 1);
	assert.equal(pegAt(line, peg.x + 6, peg.y + 6), 1);
	assert.equal(pegAt(line, peg.x + 60, peg.y), null);
	popPeg(line, 1);
	assert.equal(pegAt(line, peg.x, peg.y), null);
});

test('a resize during a repair does not leave anything behind', () => {
	const line = create();
	popPeg(line, 0);
	run(line, 1.5);
	hang(line, PHONE);
	assert.ok(line.walker.x <= PHONE.width);
	run(line, 25);
	assert.deepEqual(line.pegs, ['on', 'on']);
	assert.deepEqual(picturePlacement(line), still);
});

test('the walker sits beside the picture, or on top of it when there is no room', () => {
	assert.ok(create(LAYOUT).walker.x > LAYOUT.left + LAYOUT.pictureWidth);
	const { x } = create(PHONE).walker;
	assert.ok(x > pegPosition(create(PHONE), 0).x + 30 && x < pegPosition(create(PHONE), 1).x - 30);
});

test('a long absence is not caught up in one go', () => {
	const line = create();
	pull(line, 80);
	stepClothesline(line, 600);
	assert.ok(Number.isFinite(picturePlacement(line).x));
	assert.ok(Math.abs(picturePlacement(line).x) < 60);
});

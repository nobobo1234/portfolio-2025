import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	createStrings,
	MAX_BEND,
	movePointer,
	offsetAt,
	pluck,
	releaseStrings,
	stepStrings,
	stringAt
} from './strings';

test('places five strings around four fifths of the height', () => {
	const ys = createStrings(1000, 1000).map((s) => s.y);
	assert.deepEqual(ys, [768.5, 784.5, 800.5, 816.5, 832.5]);
});

test('a crossed string follows the pointer and slips off when pulled too far', () => {
	const strings = createStrings(1000, 1000);
	const [top, second] = strings;

	movePointer(strings, { x: 300, y: 760 }, { x: 310, y: 775 });
	assert.equal(top.held, true);
	assert.equal(top.offset, 6.5);
	assert.equal(top.bendX, 310);
	assert.equal(second.held, false);

	movePointer(strings, { x: 310, y: 775 }, { x: 320, y: 795 });
	assert.equal(top.held, false);
	assert.equal(top.offset, MAX_BEND);
	assert.equal(second.held, true);
});

test('a fast sweep plucks every string it jumps over', () => {
	const strings = createStrings(1000, 1000);
	movePointer(strings, { x: 500, y: 100 }, { x: 500, y: 990 });
	for (const s of strings) {
		assert.equal(s.held, false);
		assert.equal(s.offset, MAX_BEND);
	}
});

test('without a previous position nothing is plucked', () => {
	const strings = createStrings(1000, 1000);
	movePointer(strings, null, { x: 500, y: 990 });
	assert.ok(strings.every((s) => s.offset === 0 && !s.held));
});

test('a plucked string swings to the other side and comes to rest', () => {
	const strings = createStrings(1000, 1000);
	pluck(strings[0], 200, 10);

	let lowest = 0;
	for (let i = 0; i < 600; i++) {
		stepStrings(strings, 1 / 60);
		lowest = Math.min(lowest, strings[0].offset);
		assert.ok(Math.abs(strings[0].offset) <= 10);
	}
	assert.ok(lowest < -5);
	assert.equal(strings[0].offset, 0);
});

test('a held string waits until it is released', () => {
	const strings = createStrings(1000, 1000);
	movePointer(strings, { x: 0, y: 760 }, { x: 0, y: 775 });
	stepStrings(strings, 1);
	assert.equal(strings[0].offset, 6.5);

	releaseStrings(strings);
	stepStrings(strings, 0.05);
	assert.notEqual(strings[0].offset, 6.5);
});

test('knows the height of the drawn curve along the string', () => {
	const [string] = createStrings(1000, 1000);
	pluck(string, 500, 10);
	assert.equal(offsetAt(string, 500, 1000), 10);
	assert.equal(offsetAt(string, 0, 1000), 0);
	assert.equal(offsetAt(string, 1000, 1000), 0);

	// Bent near the left: the curve is x = 400t(1 - t) + 1000t², highest at t = 0.5.
	pluck(string, 200, 10);
	assert.ok(Math.abs(offsetAt(string, 350, 1000) - 10) < 0.001);
	assert.equal(offsetAt(string, -20, 1000), 0);
});

test('finds the string a tap is meant for', () => {
	const strings = createStrings(1000, 1000);
	assert.equal(stringAt(strings, 790), strings[1]);
	assert.equal(stringAt(strings, 755), strings[0]);
	assert.equal(stringAt(strings, 700), undefined);
	assert.equal(stringAt([], 700), undefined);
});

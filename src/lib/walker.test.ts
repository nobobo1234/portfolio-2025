import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWalker, hitsWalker, jump, stepWalker, WEIGHT, type Walker } from './walker';

function run(walker: Walker, seconds: number, vibration = 0) {
	for (let i = 0; i < seconds * 60; i++) stepWalker(walker, 1000, vibration, 1 / 60, () => 0.9);
}

test('walks on and bends the string under its weight', () => {
	const walker = createWalker(100);
	run(walker, 2);
	assert.ok(walker.x > 140);
	assert.equal(walker.feet, WEIGHT);
});

test('turns around before the edge', () => {
	const walker = createWalker(935);
	run(walker, 2);
	assert.equal(walker.direction, -1);
	assert.ok(walker.x < 945);
});

test('stands still during a pause', () => {
	const walker = createWalker(100);
	walker.pause = 1;
	run(walker, 0.9);
	assert.equal(walker.x, 100);
});

test('jumps, lands on the string and comes to rest', () => {
	const walker = createWalker(100);
	jump(walker);
	run(walker, 0.3);
	assert.ok(walker.airborne);
	assert.ok(walker.feet < -20);

	run(walker, 4);
	assert.equal(walker.airborne, false);
	assert.ok(Math.abs(walker.feet - WEIGHT) < 0.1);
});

test('follows a string that is pulled away', () => {
	const walker = createWalker(100);
	run(walker, 1, -12);
	assert.equal(walker.feet, WEIGHT - 12);
});

test('does not leap ahead after the tab was in the background', () => {
	const walker = createWalker(100);
	stepWalker(walker, 1000, 0, 60);
	assert.ok(walker.x < 102);
});

test('is hit by a point on its body only', () => {
	const walker = createWalker(100);
	assert.equal(hitsWalker(walker, 105, 15), true);
	assert.equal(hitsWalker(walker, 160, 15), false);
	assert.equal(hitsWalker(walker, 100, 80), false);
});

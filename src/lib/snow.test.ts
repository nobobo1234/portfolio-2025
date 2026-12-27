import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFlakes, isSnowSeason, stepFlakes, type Flake } from './snow';

const flake = (over: Partial<Flake> = {}): Flake => ({
	x: 100,
	y: 100,
	radius: 2,
	alpha: 0.3,
	fall: 20,
	pushX: 0,
	pushY: 0,
	sway: 0,
	phase: 0,
	...over
});

test('snows from 1 December up to and including 6 January', () => {
	assert.equal(isSnowSeason(new Date(2026, 10, 30, 23, 59)), false);
	assert.equal(isSnowSeason(new Date(2026, 11, 1)), true);
	assert.equal(isSnowSeason(new Date(2027, 0, 6, 23, 59)), true);
	assert.equal(isSnowSeason(new Date(2027, 0, 7)), false);
	assert.equal(isSnowSeason(new Date(2027, 6, 1)), false);
});

test('scales the number of flakes with the area, up to a limit', () => {
	assert.equal(createFlakes(375, 812).length, 34);
	assert.equal(createFlakes(5120, 2880).length, 180);
	assert.equal(createFlakes(0, 0).length, 0);
});

test('flakes fall and re-enter at the top', () => {
	const falling = flake();
	stepFlakes([falling], 0.05, 500, 500, null);
	assert.equal(falling.y, 101);

	const leaving = flake({ y: 501.9 });
	stepFlakes([leaving], 0.05, 500, 500, null);
	assert.equal(leaving.y, -2);
});

test('a moving pointer blows nearby flakes away, then they settle', () => {
	const near = flake();
	const far = flake({ x: 400 });
	stepFlakes([near, far], 0.016, 500, 500, { x: 80, y: 100, vx: 600, vy: 0 });
	assert.ok(near.pushX > 0);
	assert.equal(far.pushX, 0);

	const before = near.pushX;
	for (let i = 0; i < 100; i++) stepFlakes([near], 0.05, 500, 500, null);
	assert.ok(near.pushX < before * 0.01);
});

test('a pointer that is still, or exactly on a flake, is harmless', () => {
	const still = flake();
	stepFlakes([still], 0.016, 500, 500, { x: 99, y: 100, vx: 0, vy: 0 });
	assert.equal(still.pushX, 0);

	const hit = flake();
	stepFlakes([hit], 0.016, 500, 500, { x: 100, y: 100, vx: 300, vy: 0 });
	assert.ok(Number.isFinite(hit.x) && Number.isFinite(hit.y));
});

test('a flake that lands starts again at the top', () => {
	const landing = flake();
	const heights: number[] = [];
	stepFlakes([landing], 0.05, 500, 500, null, (at, fromY) => heights.push(fromY, at.y) > 0);
	assert.deepEqual(heights, [100, 101]);
	assert.equal(landing.y, -2);

	const passing = flake();
	stepFlakes([passing], 0.05, 500, 500, null, () => false);
	assert.equal(passing.y, 101);
});

test('a long pause does not make flakes jump', () => {
	const paused = flake();
	stepFlakes([paused], 3600, 500, 500, null);
	assert.equal(paused.y, 101);
});

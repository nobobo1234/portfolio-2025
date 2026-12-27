import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShow, isNewYear, launch, newYear, stepShow, strike, type Show } from './fireworks';

const run = (show: Show, seconds: number, onburst: (big: boolean) => void = () => {}) => {
	for (let i = 0; i < seconds * 60; i++) stepShow(show, 1 / 60, onburst);
};

test('there are fireworks on 31 December and 1 January only', () => {
	assert.equal(isNewYear(new Date(2026, 11, 30, 23, 59)), false);
	assert.equal(isNewYear(new Date(2026, 11, 31)), true);
	assert.equal(isNewYear(new Date(2027, 0, 1, 23, 59)), true);
	assert.equal(isNewYear(new Date(2027, 0, 2)), false);
	assert.equal(isNewYear(new Date(2027, 11, 1)), false);
});

test('the year is the new one on both days', () => {
	assert.equal(newYear(new Date(2026, 11, 31)), 2027);
	assert.equal(newYear(new Date(2027, 0, 1)), 2027);
});

test('a rocket flies to its target, bursts once and fades out', () => {
	const show = createShow();
	const bursts: boolean[] = [];
	launch(show, { x: 300, y: 600 }, { x: 320, y: 150 }, 'black');
	run(show, 0.5, (big) => bursts.push(big));
	assert.equal(bursts.length, 0);

	while (!bursts.length) stepShow(show, 1 / 60, (big) => bursts.push(big));
	const [spark] = show.sparks;
	assert.ok(Math.hypot(spark.x - 320, spark.y - 150) < 12);

	run(show, 5, (big) => bursts.push(big));
	assert.deepEqual(bursts, [false]);
	assert.equal(show.rockets.length + show.sparks.length, 0);
});

test('the big one forms the given dots, and then falls apart', () => {
	const show = createShow();
	const dots = [
		{ x: 100, y: 80, color: 'black' },
		{ x: 500, y: 160, color: 'red' }
	];
	let burst = false;
	launch(show, { x: 300, y: 600 }, { x: 300, y: 120 }, 'black', dots);
	while (!burst) stepShow(show, 1 / 60, (big) => (burst = big));
	run(show, 2);
	show.sparks.forEach((spark, i) => {
		assert.ok(Math.hypot(spark.x - dots[i].x, spark.y - dots[i].y) < 3);
		assert.equal(spark.color, dots[i].color);
	});
	run(show, 5);
	assert.equal(show.sparks.length, 0);
});

test('five different strings in one sweep give the big one, then it needs a rest', () => {
	const show = createShow();
	assert.deepEqual(
		[0, 1, 2, 3, 4].map((i) => strike(show, i, false)),
		[false, false, false, false, true]
	);
	assert.equal(
		[0, 1, 2, 3, 4].some((i) => strike(show, i, false)),
		false
	);
	run(show, 8);
	assert.equal([4, 3, 2, 1, 0].filter((i) => strike(show, i, false)).length, 1);
});

test('the same string five times, or five strings slowly, is not a sweep', () => {
	const show = createShow();
	assert.equal(
		[2, 2, 2, 2, 2].some((i) => strike(show, i, false)),
		false
	);
	for (const i of [0, 1, 2, 3, 4]) {
		assert.equal(strike(show, i, false), false);
		run(show, 0.5);
	}
});

test('on a touch screen five taps on any string are enough', () => {
	const show = createShow();
	const taps = [2, 2, 0, 2, 2].map((i) => {
		run(show, 1.5);
		return strike(show, i, true);
	});
	assert.deepEqual(taps, [false, false, false, false, true]);
	assert.equal(strike(show, 2, true), false);
});

test('wild playing cannot pile up endless rockets', () => {
	const show = createShow();
	for (let i = 0; i < 200; i++) launch(show, { x: 0, y: 600 }, { x: 0, y: 100 }, 'black');
	assert.ok(show.rockets.length <= 16);
});

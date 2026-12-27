import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	brush,
	createCover,
	dipAt,
	land,
	shake,
	stepCover,
	tread,
	type SnowCover
} from './snow-cover';

const flat = () => 100;
const total = (cover: SnowCover, from = 0, to = Infinity) =>
	cover.heights.slice(from / 5, to / 5).reduce((sum, height) => sum + height, 0);
const layer = (width: number, height: number) => {
	const cover = createCover(width, false);
	cover.heights.fill(height);
	return cover;
};

test('starts empty, or with the snow that fell before the visit', () => {
	assert.equal(total(createCover(1000, false)), 0);
	assert.ok(createCover(1000, true).heights.every((height) => height > 0 && height < 14));
});

test('a landing flake makes the layer thicker around that spot, until it is full', () => {
	const cover = createCover(1000, false);
	assert.equal(land(cover, 500, 2), true);
	assert.ok(cover.heights[100] > 0);
	assert.equal(cover.heights[50], 0);

	cover.heights.fill(14);
	assert.equal(land(cover, 500, 2), false);
	assert.equal(land(cover, -40, 2), false);
});

test('walking clears a trail and lets the snow fall', () => {
	const cover = layer(1000, 8);
	for (let i = 0; i < 40; i++) tread(cover, 500, 0.016, 1, flat);
	assert.ok(cover.heights[100] < 2);
	assert.equal(cover.heights[50], 8);
	assert.ok(cover.crumbs.length > 0);
});

test('brushing only clears the part that was touched', () => {
	const cover = layer(1000, 8);
	for (let i = 0; i < 5; i++) brush(cover, 200, 400, flat);
	assert.ok(total(cover, 200, 400) < 60);
	assert.equal(total(cover, 600, 800), 320);
	assert.ok(cover.crumbs.every(({ x }) => x > 180 && x < 420));
});

test('a hard pluck shakes off more than a soft one', () => {
	const soft = layer(1000, 8);
	const hard = layer(1000, 8);
	shake(soft, 500, 0.3, flat);
	shake(hard, 500, 1, flat);
	assert.ok(total(hard) < total(soft));
	assert.ok(total(soft) < total(layer(1000, 8)));
});

test('fallen snow disappears', () => {
	const cover = layer(1000, 8);
	shake(cover, 500, 1, flat);
	for (let i = 0; i < 100; i++) stepCover(cover, 0.05, 1000);
	assert.equal(cover.crumbs.length, 0);
});

test('the layer weighs the string down, most in the middle', () => {
	const cover = layer(1000, 8);
	for (let i = 0; i < 100; i++) stepCover(cover, 0.05, 1000);
	assert.ok(dipAt(cover, 500, 1000) > 5);
	assert.ok(dipAt(cover, 100, 1000) < dipAt(cover, 500, 1000));
	assert.equal(dipAt(cover, 0, 1000), 0);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run, testStage } from './extra-test-stage';
import { createLeaves } from './leaves';

function autumn() {
	const stage = testStage();
	stage.walker = null;
	const pile = createLeaves();
	pile.resize?.(stage, false);
	return { stage, pile };
}

test('some leaves already lie on the top string, and more of them land', () => {
	const { stage, pile } = autumn();
	const before = pile.leaves.filter(({ resting }) => resting).length;
	assert.ok(before > 2 && before < pile.leaves.length);

	run(pile, stage, 90);
	const resting = pile.leaves.filter((leaf) => leaf.resting);
	assert.ok(resting.length > before);
	assert.ok(resting.every(({ y }) => y === stage.strings[0].y));
	assert.ok(stage.strings.every(({ offset, velocity }) => offset === 0 && velocity === 0));
});

test('plucking the top string throws off the leaves nearby', () => {
	const { stage, pile } = autumn();
	const [leaf] = pile.leaves.filter(({ resting }) => resting);
	pile.plucked?.(stage, 1, leaf.x);
	assert.equal(leaf.resting, true);
	pile.plucked?.(stage, 0, leaf.x);
	assert.equal(leaf.resting, false);
	assert.ok(leaf.vy < 0);
});

test('a quick pointer blows them away, a slow one does not', () => {
	const { stage, pile } = autumn();
	const [leaf] = pile.leaves.filter(({ resting }) => resting);
	pile.wind?.(stage, { x: leaf.x, y: leaf.y - 10, vx: 40, vy: 0 });
	assert.equal(leaf.resting, true);
	pile.wind?.(stage, { x: leaf.x, y: leaf.y - 10, vx: 900, vy: 0 });
	assert.equal(leaf.resting, false);
	assert.ok(leaf.vx > 0);
});

test('the walker kicks the leaf in front of him', () => {
	const stage = testStage();
	const pile = createLeaves();
	pile.resize?.(stage, false);
	const [leaf] = pile.leaves.filter(({ resting }) => resting);
	stage.walker!.x = leaf.x - 10;
	run(pile, stage, 0.02);
	assert.equal(leaf.resting, false);
	assert.ok(leaf.vx > 0 && leaf.vy < 0);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBalloon } from './balloon';
import { run, testStage } from './extra-test-stage';

function party() {
	const stage = testStage();
	const extra = createBalloon();
	run(extra, stage, 4);
	return { stage, extra };
}

test('the balloon floats above him on a string', () => {
	const { stage, extra } = party();
	const { balloon } = extra;
	assert.ok(balloon?.held);
	assert.equal(balloon.size, 1);
	assert.ok(balloon.y < stage.strings[0].y - 70);
	assert.ok(Math.abs(balloon.x - stage.walker!.x) < 40);
});

test('he lets go when you tap him, and gets a new one', () => {
	const { stage, extra } = party();
	assert.equal(extra.tap!(stage, 500, stage.strings[0].y - 15), true);
	assert.equal(extra.balloon?.held, false);
	// Without a balloon in his hand the tap is for himself.
	assert.equal(extra.tap!(stage, 500, stage.strings[0].y - 15), false);
	run(extra, stage, 20);
	assert.equal(extra.balloon?.held, true);
});

test('it pops when you tap it, which makes him jump', () => {
	const { stage, extra } = party();
	const { x, y } = extra.balloon!;
	assert.equal(extra.tap!(stage, x, y), true);
	assert.equal(extra.balloon, null);
	assert.equal(stage.walker!.airborne, true);
	run(extra, stage, 4);
	assert.ok(extra.balloon);
});

test('nobody holds a balloon before he is there', () => {
	const stage = testStage();
	stage.walker = null;
	const extra = createBalloon();
	run(extra, stage, 5);
	assert.equal(extra.balloon, null);
});

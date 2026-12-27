import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run, testStage } from './extra-test-stage';
import { createHammock } from './hammock';

function nap() {
	const stage = testStage();
	stage.walker = null;
	return { stage, hammock: createHammock() };
}

test('the strings hang down in the middle and are fixed at both ends', () => {
	const { stage, hammock } = nap();
	assert.equal(hammock.droopAt!(stage, 0), 0);
	assert.ok(Math.abs(hammock.droopAt!(stage, 1000)) < 0.001);
	assert.ok(hammock.droopAt!(stage, 500) > 50);
});

test('nothing moves the strings while he sleeps', () => {
	const { stage, hammock } = nap();
	const before = hammock.droopAt!(stage, 250);
	run(hammock, stage, 30);
	assert.equal(hammock.droopAt!(stage, 250), before);
	assert.equal(hammock.awake, 0);
});

test('one tap rocks him, the next one wakes him, and then he dozes off again', () => {
	const { stage, hammock } = nap();
	const y = stage.strings[0].y;
	assert.equal(hammock.tap!(stage, 100, y), false);
	assert.equal(hammock.tap!(stage, 495, y - 5), true);
	assert.equal(hammock.awake, 0);
	run(hammock, stage, 0.4);
	assert.ok(Math.abs(hammock.sway) > 6);

	assert.equal(hammock.tap!(stage, 500 + hammock.sway, y - 5), true);
	assert.ok(hammock.awake > 2);
	run(hammock, stage, 25);
	assert.equal(hammock.awake, 0);
	assert.equal(hammock.sway, 0);
});

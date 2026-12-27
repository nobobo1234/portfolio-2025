import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBirds } from './birds';
import { run, testStage } from './extra-test-stage';

function settled() {
	const stage = testStage();
	const flock = createBirds();
	flock.resize?.(stage, false);
	run(flock, stage, 12);
	return { stage, flock };
}

test('all birds find a place on a string, without touching it', () => {
	const { stage, flock } = settled();
	for (const bird of flock.birds) {
		assert.notEqual(bird.string, null);
		if (bird.flight) continue;
		assert.equal(bird.y, stage.strings[bird.string!].y);
		assert.ok(bird.x > 0 && bird.x < stage.width);
	}
	assert.ok(stage.strings.every(({ offset, velocity }) => offset === 0 && velocity === 0));
});

test('everyone leaves a string that is plucked, and comes back elsewhere', () => {
	const { stage, flock } = settled();
	// Away from the walker, who makes birds hop too.
	stage.walker = null;
	run(flock, stage, 3);
	const [{ string }] = flock.birds;
	const onString = flock.birds.filter((bird) => bird.string === string);
	const farAway = flock.birds.filter((bird) => bird.string !== string && bird.x > 111);
	flock.plucked?.(stage, string!, 0);
	run(flock, stage, 0.7);
	assert.ok(onString.every(({ flight }) => flight !== null));
	assert.ok(farAway.every(({ flight }) => flight === null));

	run(flock, stage, 6);
	assert.ok(onString.every((bird) => bird.flight === null && bird.string !== null));
});

test('a bird hops over the walker', () => {
	const { stage, flock } = settled();
	const [bird] = flock.birds;
	Object.assign(bird, { string: 0, x: 520, flight: null, leavesIn: null });
	stage.walker!.x = 500;
	stage.walker!.direction = 1;
	run(flock, stage, 0.05);
	assert.ok(bird.flight);
	run(flock, stage, 1);
	assert.ok(bird.x < 500);
});

test('they already sit there for visitors who prefer reduced motion', () => {
	const stage = testStage();
	const flock = createBirds();
	flock.resize?.(stage, true);
	assert.ok(flock.birds.length > 3);
	assert.ok(flock.birds.every(({ string, y }) => string !== null && y === stage.strings[string].y));
});

test('they stay on the strings when the window changes', () => {
	const { flock } = settled();
	const narrow = testStage(390, 800);
	flock.resize?.(narrow, false);
	run(flock, narrow, 8);
	assert.equal(flock.birds.length, 4);
	assert.ok(flock.birds.every(({ x, flight }) => flight || (x > 0 && x < 390)));
});

test('they fly below the text', () => {
	const { stage, flock } = settled();
	stage.text.bottom = 540;
	for (let round = 0; round < 5; round++) {
		for (const string of [0, 1, 2, 3, 4]) flock.plucked?.(stage, string, 500);
		for (let i = 0; i < 120; i++) {
			flock.step?.(stage, 1 / 60);
			for (const { y } of flock.birds) assert.ok(y > 580, String(y));
		}
	}
});

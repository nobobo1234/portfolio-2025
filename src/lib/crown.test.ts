import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCrown } from './crown';
import { testStage } from './extra-test-stage';
import { jump, stepWalker } from './walker';

test('the crown stays on his head, except during a jump', () => {
	const stage = testStage();
	const walker = stage.walker!;
	const crown = createCrown();
	const step = () => {
		stepWalker(walker, 1000, 0, 1 / 60, () => 0.9);
		crown.step?.(stage, 1 / 60);
	};
	for (let i = 0; i < 60; i++) step();
	assert.equal(crown.lift, 0);

	jump(walker);
	let highest = 0;
	for (let i = 0; i < 50; i++) {
		step();
		highest = Math.max(highest, crown.lift);
	}
	assert.ok(highest > 10 && highest < 60, String(highest));
	for (let i = 0; i < 120; i++) step();
	assert.equal(crown.lift, 0);
});

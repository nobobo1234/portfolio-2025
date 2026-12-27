import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visibilityAt } from './extra';
import { testStage } from './extra-test-stage';

test('things nearly vanish behind the text and stay out of the navigation', () => {
	const stage = testStage();
	assert.ok(visibilityAt(stage, 500, 400) < 0.15);
	assert.ok(visibilityAt(stage, 500, 460) < 0.5);
	assert.equal(visibilityAt(stage, 500, 600), 1);
	assert.equal(visibilityAt(stage, 100, 400), 1);
	assert.equal(visibilityAt(stage, 100, 40), 0);
});

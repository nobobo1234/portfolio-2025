import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testStage } from './extra-test-stage';
import { sunHeight, sunPlace } from './sky';

test('the sun follows the clock', () => {
	assert.ok(sunHeight(13.75) > 0.99);
	assert.ok(sunHeight(9) > 0.4 && sunHeight(9) < sunHeight(12));
	assert.ok(sunHeight(21.5) > 0 && sunHeight(21.5) < 0.15);
	for (const night of [23, 23.99, 0, 3, 5]) assert.ok(sunHeight(night) < 0, String(night));
});

test('beside the text there is room for the sun at any height', () => {
	const stage = testStage(1440, 900);
	stage.text = { left: 310, top: 380, right: 1130, bottom: 520 };
	for (let height = 0; height <= 1; height += 0.05) {
		const { x, y, radius } = sunPlace(stage, height, 760);
		assert.ok(x - radius > 1130 && x + radius <= 1440);
		assert.ok(y - radius >= 64);
	}
	assert.equal(sunPlace(stage, 0, 760).y, 760);
});

test('on a phone it skips the text', () => {
	const stage = testStage(390, 844);
	stage.text = { left: 20, top: 360, right: 370, bottom: 490 };
	for (let height = 0; height <= 1; height += 0.02) {
		const { y, radius } = sunPlace(stage, height, 730);
		assert.ok(y + radius <= 360 || y - radius >= 490, String(height));
		assert.ok(y - radius >= 64);
	}
});

test('at night it is completely below the lowest string', () => {
	const stage = testStage(1440, 900);
	const { y, radius } = sunPlace(stage, sunHeight(23.5), 760);
	assert.ok(y - radius > 760);
});

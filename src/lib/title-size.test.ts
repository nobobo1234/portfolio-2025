import assert from 'node:assert/strict';
import { test } from 'node:test';
import { titleSize } from './title-size';

test('sizes a title by its longest word', () => {
	assert.equal(titleSize('SSRA'), 'short');
	assert.equal(titleSize('Good Vibes Runclub'), 'short');
	assert.equal(titleSize('JE-Architecten'), 'medium');
	assert.equal(titleSize('Landelijke Econometristendag'), 'long');
	assert.equal(titleSize(''), 'short');
});

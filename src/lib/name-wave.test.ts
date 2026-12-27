import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mailLink, MAX_WAVE, nameWave, waveAt } from './name-wave';

const peak = (name: string) =>
	Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(waveAt(nameWave(name), i / 199))));

test('without a name the string is straight', () => {
	assert.equal(peak(''), 0);
	assert.equal(peak('   '), 0);
});

test('every name has its own wave, whatever the capitals', () => {
	assert.deepEqual(nameWave('Sanne'), nameWave(' sanne '));
	assert.notDeepEqual(nameWave('Sanne'), nameWave('Noah'));
	assert.notDeepEqual(nameWave('Lena'), nameWave('Lean'));
});

test('the wave is visible but always fits, in any script', () => {
	for (const name of [
		'Bo',
		'Noah',
		'aaaaaaaaaaaaaaaaaaaa',
		'Zoë-Anne van der Berg',
		'小明',
		'🙂'
	]) {
		assert.ok(peak(name) > 1, name);
		assert.ok(peak(name) <= MAX_WAVE, name);
	}
});

test('the ends of the string stay in place', () => {
	const wave = nameWave('Noah');
	assert.ok(Math.abs(waveAt(wave, 0)) < 1e-9);
	assert.ok(Math.abs(waveAt(wave, 1)) < 1e-9);
});

test('the mail link gets a subject with the name', () => {
	assert.equal(mailLink('a@b.nl', '  '), 'mailto:a@b.nl');
	assert.equal(
		mailLink('a@b.nl', ' Jan & Co?'),
		'mailto:a@b.nl?subject=Something%20that%20sounds%20like%20Jan%20%26%20Co%3F'
	);
});

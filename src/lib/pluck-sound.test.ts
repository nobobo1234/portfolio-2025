import assert from 'node:assert/strict';
import { test } from 'node:test';
import { letterFrequency, pluckSamples } from './pluck-sound';

const loudness = (samples: Float32Array) =>
	Math.sqrt(samples.reduce((sum, sample) => sum + sample ** 2, 0) / samples.length);

test('a plucked note starts loud, fades out and never clips', () => {
	const samples = pluckSamples(220, 44100, 1.6);
	assert.equal(samples.length, 70560);
	assert.ok(samples.every((sample) => Math.abs(sample) <= 1));
	assert.ok(loudness(samples.slice(-4410)) < loudness(samples.slice(0, 4410)) / 4);
});

test('the note repeats at its own pitch', () => {
	const samples = pluckSamples(147, 44100, 0.5);
	const period = 300;
	let difference = 0;
	for (let i = 4000; i < 5000; i++) difference += Math.abs(samples[i] - samples[i + period]);
	assert.ok(difference / 1000 < 0.1);
});

test('every character has an audible pitch', () => {
	for (const letter of ['a', 'Z', 'ë', '-', ' ', '明']) {
		const frequency = letterFrequency(letter);
		assert.ok(frequency >= 140 && frequency <= 600, letter);
	}
	assert.equal(letterFrequency('n'), letterFrequency('N'));
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countWords, readingMinutes, stringLengths } from './reading-time';

const paragraph = (...texts: string[]) => ({
	type: 'paragraph',
	content: texts.map((text) => ({ type: 'text', text }))
});
const doc = (...content: object[]) => JSON.stringify({ type: 'doc', content });

test('counts the words of a post, also in nested lists', () => {
	assert.equal(countWords(doc(paragraph('One two'), paragraph('three'))), 3);
	const list = { type: 'bulletList', content: [{ type: 'listItem', content: [paragraph('a b')] }] };
	assert.equal(countWords(doc(list)), 2);
});

test('a word with half of it in bold is one word', () => {
	assert.equal(countWords(doc(paragraph('un', 'believable'))), 1);
});

test('empty or broken content has no words', () => {
	assert.equal(countWords(doc()), 0);
	assert.equal(countWords('not json'), 0);
});

test('rounds to minutes, with at least one', () => {
	assert.equal(readingMinutes(0), 1);
	assert.equal(readingMinutes(480), 2);
	assert.equal(readingMinutes(1400), 7);
});

test('the longest post gets the full length and none becomes too short to see', () => {
	assert.deepEqual(stringLengths([1000, 500, 10]), [1, 0.5, 0.12]);
	assert.deepEqual(stringLengths([0]), [1]);
	assert.deepEqual(stringLengths([]), []);
});

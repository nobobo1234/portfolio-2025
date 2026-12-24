import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropIndex, moveItem } from './reorder';

test('moves an item without changing the original list', () => {
	const list = ['a', 'b', 'c', 'd'];
	assert.deepEqual(moveItem(list, 0, 2), ['b', 'c', 'a', 'd']);
	assert.deepEqual(moveItem(list, 3, 0), ['d', 'a', 'b', 'c']);
	assert.deepEqual(list, ['a', 'b', 'c', 'd']);
});

test('drops on the nearest row and stays inside the list', () => {
	assert.equal(dropIndex(1, 20, 50, 4), 1);
	assert.equal(dropIndex(1, 30, 50, 4), 2);
	assert.equal(dropIndex(1, -500, 50, 4), 0);
	assert.equal(dropIndex(1, 500, 50, 4), 3);
});

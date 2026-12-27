import assert from 'node:assert/strict';
import { test } from 'node:test';
import { today } from './today';

const now = new Date(2026, 11, 27, 15, 30);
const day = (search: string, from = now) => {
	const date = today(from, search);
	return [date.getFullYear(), date.getMonth() + 1, date.getDate()];
};

test('is simply the date of the visitor', () => {
	assert.equal(today(now, ''), now);
	assert.equal(today(now, '?ref=mail'), now);
});

test('a day in the address shows the next time it is that day', () => {
	assert.deepEqual(day('?day=12-31'), [2026, 12, 31]);
	assert.deepEqual(day('?day=01-01'), [2027, 1, 1]);
	assert.deepEqual(day('?ref=mail&day=4-9'), [2027, 4, 9]);
	assert.deepEqual(day('?day=12-27'), [2026, 12, 27]);
});

test('a day that does not exist is ignored', () => {
	for (const value of [
		'',
		'13-01',
		'02-30',
		'00-10',
		'12-00',
		'2026-12-31',
		'x',
		'12-31x',
		'-1-1'
	]) {
		assert.equal(today(now, `?day=${value}`), now, value);
	}
});

test('29 February only exists in a leap year', () => {
	assert.equal(today(now, '?day=02-29'), now);
	assert.deepEqual(day('?day=02-29', new Date(2028, 0, 5)), [2028, 2, 29]);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extrasOn, isBirthday, isKingsDay, seasonOf } from './season';

const on = (month: number, day: number, year = 2027) => new Date(year, month - 1, day);

test('every season starts and ends on its own day', () => {
	const days: [number, number, ReturnType<typeof seasonOf>][] = [
		[1, 6, 'winter'],
		[1, 7, null],
		[2, 28, null],
		[3, 1, 'spring'],
		[5, 31, 'spring'],
		[6, 1, 'summer'],
		[8, 31, 'summer'],
		[9, 1, 'autumn'],
		[11, 30, 'autumn'],
		[12, 1, 'winter'],
		[12, 31, 'winter']
	];
	for (const [month, day, season] of days) {
		assert.equal(seasonOf(on(month, day)), season, `${month}-${day}`);
	}
	assert.equal(seasonOf(new Date(2027, 7, 31, 23, 59, 59)), 'summer');
});

test('a leap day is still a day without a season', () => {
	assert.equal(seasonOf(on(2, 29, 2028)), null);
	assert.equal(seasonOf(on(3, 1, 2028)), 'spring');
});

test("King's Day is a day earlier when it would be a Sunday", () => {
	assert.equal(isKingsDay(on(4, 27, 2027)), true);
	assert.equal(isKingsDay(on(4, 26, 2027)), false);
	assert.equal(isKingsDay(on(4, 28, 2027)), false);
	// 27 April 2031 is a Sunday.
	assert.equal(isKingsDay(on(4, 26, 2031)), true);
	assert.equal(isKingsDay(on(4, 27, 2031)), false);
	assert.equal(isKingsDay(on(5, 27, 2027)), false);
});

test('the birthday is on 25 February, every year', () => {
	for (const year of [2027, 2028]) {
		assert.equal(isBirthday(on(2, 24, year)), false);
		assert.equal(isBirthday(on(2, 25, year)), true);
		assert.equal(isBirthday(on(2, 26, year)), false);
	}
	assert.equal(isBirthday(on(3, 25)), false);
});

test('every day has its own extras', () => {
	assert.deepEqual(extrasOn(on(2, 24)), []);
	assert.deepEqual(extrasOn(on(2, 25)), ['balloon']);
	assert.deepEqual(extrasOn(on(2, 26)), []);
	assert.deepEqual(extrasOn(on(4, 1)), ['birds']);
	assert.deepEqual(extrasOn(on(4, 27)), ['birds', 'crown']);
	assert.deepEqual(extrasOn(on(7, 1)), ['sky', 'hammock']);
	assert.deepEqual(extrasOn(on(10, 1)), ['leaves']);
	assert.deepEqual(extrasOn(on(12, 31)), []);
});

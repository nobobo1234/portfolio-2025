import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	closingLine,
	createStopwatch,
	elapsedSeconds,
	follow,
	isWorthFollowing,
	nextPiece,
	poseAfter,
	progressAt,
	readingRange,
	scrollForHeading,
	snoresAfter,
	startStopwatch,
	stopStopwatch,
	stringPosition
} from './reading-companion';
import { createWalker } from './walker';

const VIEWPORT = 900;
const range = readingRange(5000, VIEWPORT);

test('the piece ends when its last line is above the string', () => {
	assert.ok(range.end > 5000 - VIEWPORT);
	assert.ok(range.end < 5000);
	assert.equal(progressAt(0, range), 0);
	assert.equal(progressAt(range.end / 2, range), 0.5);
	assert.equal(progressAt(range.end, range), 1);
});

test('progress stays between the ends of the string', () => {
	assert.equal(progressAt(-80, range), 0);
	assert.equal(progressAt(99999, range), 1);
});

test('a piece that hardly scrolls is not worth following', () => {
	assert.equal(isWorthFollowing(readingRange(600, VIEWPORT)), false);
	assert.equal(isWorthFollowing(readingRange(900, VIEWPORT)), false);
	assert.equal(isWorthFollowing(range), true);
	assert.equal(progressAt(0, readingRange(600, VIEWPORT)), 0);
});

test('a heading scrolls to just below the top of the screen', () => {
	const top = 2000 - scrollForHeading(2000, range);
	assert.ok(top > 0 && top < 150);
	assert.equal(scrollForHeading(20, range), 0);
});

test('headings in the last screen stay in order, apart and on screen', () => {
	const headings = [3800, 4200, 4400, 4600, 4800, 4950];
	const scrolls = headings.map((y) => scrollForHeading(y, range));
	scrolls.forEach((scroll, i) => {
		assert.ok(scroll <= range.end);
		assert.ok(headings[i] - scroll > 0 && headings[i] - scroll < VIEWPORT);
		if (i > 0) assert.ok(scroll > scrolls[i - 1] + 10);
	});
});

test('the string keeps room for the walker at both ends', () => {
	for (const width of [390, 1440]) {
		assert.ok(stringPosition(0, width) >= 30);
		assert.ok(stringPosition(1, width) <= width - 30);
		assert.equal(stringPosition(0.5, width), width / 2);
	}
});

test('the walker walks to where the reader is and then stands still', () => {
	const walker = createWalker(100);
	assert.equal(follow(walker, 300, 1 / 60), true);
	assert.ok(walker.x > 100 && walker.x < 300);
	for (let i = 0; i < 180; i++) follow(walker, 300, 1 / 60);
	assert.ok(Math.abs(walker.x - 300) < 1);
	const { x, stride } = walker;
	assert.equal(follow(walker, 300, 1 / 60), false);
	assert.deepEqual([walker.x, walker.stride], [x, stride]);
});

test('scrolling back is a moonwalk: backwards, but still facing forward', () => {
	const walker = createWalker(300);
	follow(walker, 100, 1 / 60);
	assert.ok(walker.x < 300);
	assert.ok(walker.stride < 0);
	assert.equal(walker.direction, 1);
});

test('he sits down after 9 seconds and sleeps after 30', () => {
	assert.equal(poseAfter(0, false), 'standing');
	assert.equal(poseAfter(8.9, false), 'standing');
	assert.equal(poseAfter(9, false), 'sitting');
	assert.equal(poseAfter(29.9, false), 'sitting');
	assert.equal(poseAfter(30, false), 'sleeping');
});

test('at the end he sits down right away', () => {
	assert.equal(poseAfter(0, true), 'sitting');
	assert.equal(poseAfter(30, true), 'sleeping');
});

test('three snores appear one by one and then nothing moves anymore', () => {
	assert.equal(snoresAfter(30), 0);
	assert.equal(snoresAfter(31.5), 1);
	assert.equal(snoresAfter(34), 3);
	assert.equal(snoresAfter(4000), 3);
});

test('the stopwatch only counts while it runs', () => {
	const watch = createStopwatch();
	assert.equal(elapsedSeconds(watch, 5000), 0);
	startStopwatch(watch, 1000);
	startStopwatch(watch, 2000);
	assert.equal(elapsedSeconds(watch, 4000), 3);
	stopStopwatch(watch, 5000);
	stopStopwatch(watch, 9000);
	assert.equal(elapsedSeconds(watch, 60000), 4);
	startStopwatch(watch, 60000);
	assert.equal(elapsedSeconds(watch, 61000), 5);
});

test('the closing line compares the real time with the estimate', () => {
	assert.match(closingLine(222, 4), /^You read that in 3:42\. I said 4 min\. /);
	assert.match(closingLine(65.9, 1), /1:05/);
});

test('the closing line has four variants, depending on the pace', () => {
	const remarks = [0.1, 0.5, 1, 2].map((pace) => closingLine(pace * 240, 4).split('min. ')[1]);
	assert.equal(new Set(remarks).size, 4);
	assert.equal(closingLine(0.8 * 240, 4).split('min. ')[1], remarks[2]);
});

test('someone who opens the page at the end did not read it in no time', () => {
	assert.doesNotMatch(closingLine(0.2, 4), /0:00/);
});

test('the next piece is the one below it on the homepage, and after the last comes the first', () => {
	const pieces = ['new', 'middle', 'old'].map((slug) => ({ slug }));
	assert.equal(nextPiece(pieces, 'new')?.slug, 'middle');
	assert.equal(nextPiece(pieces, 'old')?.slug, 'new');
	assert.equal(nextPiece(pieces, 'not-published-yet')?.slug, 'new');
});

test('the only piece has no next one', () => {
	assert.equal(nextPiece([{ slug: 'only' }], 'only'), null);
	assert.equal(nextPiece([], 'draft'), null);
});

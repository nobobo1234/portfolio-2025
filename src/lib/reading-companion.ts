import type { Walker } from './walker';

/** Where a piece is on the page, and how far you scroll to read it. All in px. */
export interface ReadingRange {
	textBottom: number;
	viewport: number;
	/** Scroll position at which the last line is in view. Reading starts at the top of the page. */
	end: number;
}

export type Pose = 'standing' | 'sitting' | 'sleeping';

export interface Stopwatch {
	/** Milliseconds from earlier runs. */
	total: number;
	/** When the current run started, or null while it stands still. */
	since: number | null;
}

/** Height at the bottom of the screen that is taken by the string, with some air above it. */
const STRING_ROOM = 110;
/** Space above a heading after jumping to it. */
const HEADING_ROOM = 64;
/** Shortest scroll that is worth walking, as a share of the screen. */
const SHORTEST_WALK = 0.3;
const SIT_AFTER = 9;
const SLEEP_AFTER = 30;
const SNORES = 3;
const SNORE_EVERY = 1.1;
/** How quickly the walker catches up with the reader, per second. */
const CATCH_UP = 7;
const STRIDE_PER_PX = 0.24;
/** Keeps his legs from becoming a blur after a big jump. */
const MAX_STRIDE = 0.45;
const CLOSE_ENOUGH = 0.6;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function readingRange(textBottom: number, viewport: number): ReadingRange {
	return { textBottom, viewport, end: textBottom - viewport + STRING_ROOM };
}

export function isWorthFollowing({ end, viewport }: ReadingRange): boolean {
	return end >= viewport * SHORTEST_WALK;
}

/** How far the reader is, from 0 to 1. */
export function progressAt(scroll: number, { end }: ReadingRange): number {
	return end > 0 ? clamp(scroll / end, 0, 1) : 0;
}

/**
 * Where to scroll to for a heading. Headings in the last screen can't reach the top anymore; they
 * share what is left of the scroll, so each of them keeps its own place on the string.
 */
export function scrollForHeading(top: number, { textBottom, viewport, end }: ReadingRange): number {
	const rest = Math.min(viewport, end) / 2;
	const lastFree = end - rest + HEADING_ROOM;
	if (top <= lastFree) return Math.max(top - HEADING_ROOM, 0);
	return end - rest + (rest * (top - lastFree)) / (textBottom - lastFree);
}

/** Place on the string for a progress from 0 to 1. */
export function stringPosition(progress: number, width: number): number {
	const margin = Math.max(32, width * 0.04);
	return margin + progress * (width - 2 * margin);
}

/** Moves the walker towards the reader, mutating it in place. Tells whether he had to walk. */
export function follow(walker: Walker, target: number, seconds: number): boolean {
	const gap = target - walker.x;
	if (Math.abs(gap) <= CLOSE_ENOUGH) return false;

	const move = gap * (1 - Math.exp(-CATCH_UP * seconds));
	walker.x += move;
	// He keeps facing forward, so scrolling back makes him moonwalk.
	walker.stride += clamp(move * STRIDE_PER_PX, -MAX_STRIDE, MAX_STRIDE);
	return true;
}

/** @param quiet Seconds since the reader last scrolled. */
export function poseAfter(quiet: number, atEnd: boolean): Pose {
	if (quiet >= SLEEP_AFTER) return 'sleeping';
	return atEnd || quiet >= SIT_AFTER ? 'sitting' : 'standing';
}

/** They appear one by one and then stay put, so nothing moves while someone is reading. */
export function snoresAfter(quiet: number): number {
	return clamp(Math.floor((quiet - SLEEP_AFTER) / SNORE_EVERY), 0, SNORES);
}

export function createStopwatch(): Stopwatch {
	return { total: 0, since: null };
}

export function startStopwatch(watch: Stopwatch, now: number): void {
	watch.since ??= now;
}

export function stopStopwatch(watch: Stopwatch, now: number): void {
	if (watch.since !== null) watch.total += now - watch.since;
	watch.since = null;
}

export function elapsedSeconds({ total, since }: Stopwatch, now: number): number {
	return (total + (since === null ? 0 : now - since)) / 1000;
}

function remark(pace: number): string {
	if (pace < 0.15) return 'You scrolled, didn’t you?';
	if (pace < 0.75) return 'Faster than I can talk.';
	if (pace < 1.5) return 'Right on the beat.';
	return 'You took your time. I like that.';
}

/** Last words of a piece: the time it really took next to the estimate. */
export function closingLine(seconds: number, minutes: number): string {
	// The page was opened at the end, for instance by reloading it there.
	if (seconds < 1) return 'You were already done when I got here.';

	const whole = Math.floor(seconds);
	const clock = `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
	return `You read that in ${clock}. I said ${minutes} min. ${remark(seconds / (minutes * 60))}`;
}

/** The piece after the current one in the order of the homepage, starting over after the last. */
export function nextPiece<T extends { slug: string }>(pieces: T[], current: string): T | null {
	const index = pieces.findIndex(({ slug }) => slug === current);
	const next = pieces[(index + 1) % pieces.length];
	return next && next.slug !== current ? next : null;
}

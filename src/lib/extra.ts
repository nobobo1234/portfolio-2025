import type { GuitarString } from './strings';
import type { Walker } from './walker';

/** The hero, as far as the extras for a season or a special day need it. */
export interface Stage {
	readonly width: number;
	readonly height: number;
	readonly strings: GuitarString[];
	/** Null as long as he isn't there. */
	readonly walker: Walker | null;
	/** Where the text is. */
	readonly text: { left: number; top: number; right: number; bottom: number };
	readonly ink: string;
	readonly paper: string;
	/** Height of a string at a given x, with everything that pulls on it. */
	heightAt(string: number, x: number): number;
}

/** Pointer position in px, with its velocity in px/s. */
export interface Gust {
	x: number;
	y: number;
	vx: number;
	vy: number;
}

/**
 * Something that is added to the strings and the walker. It never moves a string by itself: only
 * visitors do that.
 */
export interface Extra {
	/** The walker stays away, because this shows him in another way. */
	replacesWalker?: boolean;
	/** Vibrations of the strings compared to normal. */
	pitch?: number;
	/** How far the strings hang down at a given x. */
	droopAt?(stage: Stage, x: number): number;
	/** @param still Whether it only needs to look good as a still image. */
	resize?(stage: Stage, still: boolean): void;
	step?(stage: Stage, seconds: number): void;
	drawBehind?(ctx: CanvasRenderingContext2D, stage: Stage): void;
	draw?(ctx: CanvasRenderingContext2D, stage: Stage): void;
	/** The visitor plucked a string. */
	plucked?(stage: Stage, string: number, x: number): void;
	wind?(stage: Stage, gust: Gust): void;
	/** Returns whether the tap was meant for this. */
	tap?(stage: Stage, x: number, y: number): boolean;
}

/** Room for the navigation, in px. */
export const NAVIGATION = 64;

export const between = (min: number, max: number) => min + Math.random() * (max - min);
export const clamp = (value: number, min: number, max: number) =>
	Math.min(Math.max(value, min), max);

export function distanceToText({ text }: Stage, x: number, y: number): number {
	const dx = Math.max(text.left - x, x - text.right, 0);
	const dy = Math.max(text.top - y, y - text.bottom, 0);
	return Math.hypot(dx, dy);
}

/** Keeps the text readable and the navigation clear, for small things that fly around. */
export function visibilityAt(stage: Stage, x: number, y: number): number {
	const belowNavigation = clamp((y - NAVIGATION) / 30, 0, 1);
	return belowNavigation * Math.min(1, 0.12 + distanceToText(stage, x, y) / 40);
}

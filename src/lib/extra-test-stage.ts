import type { Extra, Stage } from './extra';
import { createStrings } from './strings';
import { createWalker } from './walker';

type TestStage = { -readonly [Key in keyof Stage]: Stage[Key] };

/** A hero without a browser, for the tests. */
export function testStage(width = 1000, height = 800): TestStage {
	const strings = createStrings(width, height);
	return {
		width,
		height,
		strings,
		walker: createWalker(500),
		text: { left: 250, top: 330, right: 750, bottom: 450 },
		ink: '#121212',
		paper: '#fdfbf6',
		heightAt: (i) => strings[i].y + strings[i].offset
	};
}

export function run(extra: Extra, stage: Stage, seconds: number) {
	for (let i = 0; i < seconds * 60; i++) extra.step?.(stage, 1 / 60);
}

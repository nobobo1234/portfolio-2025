/** Highest point of the wave, in px. */
export const MAX_WAVE = 34;

const HARMONICS = 9;

/** Turns a name into the strengths of a string's harmonics, so each name looks different. */
export function nameWave(name: string): number[] {
	const strengths = new Array<number>(HARMONICS).fill(0);
	[...name.trim().toLowerCase()].forEach((letter, i) => {
		const harmonic = ((letter.codePointAt(0) ?? 0) * 7 + i * 3) % HARMONICS;
		strengths[harmonic] += (13 / Math.sqrt(harmonic + 1)) * (i % 2 ? 1 : -1);
	});

	const total = strengths.reduce((sum, strength) => sum + Math.abs(strength), 0);
	const scale = total > MAX_WAVE ? MAX_WAVE / total : 1;
	return strengths.map((strength) => strength * scale);
}

/** Height of the wave at a point along the string, from 0 to 1. */
export function waveAt(strengths: number[], t: number): number {
	const wave = strengths.reduce(
		(sum, strength, i) => sum + strength * Math.sin((i + 2) * 2 * Math.PI * t),
		0
	);
	return wave * Math.sin(Math.PI * t);
}

export function mailSubject(name: string): string {
	return `Something that sounds like ${name.trim()}`;
}

export function mailLink(email: string, name: string): string {
	return name.trim()
		? `mailto:${email}?subject=${encodeURIComponent(mailSubject(name))}`
		: `mailto:${email}`;
}

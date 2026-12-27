import {
	between,
	clamp,
	distanceToText,
	NAVIGATION,
	visibilityAt,
	type Extra,
	type Stage
} from './extra';

const SUNRISE = 5.5;
const SUNSET = 22;
const DAY = [220, 161, 60];
const DUSK = [200, 104, 58];
/** Height of the sun, from 0 to 1, below which it goes down behind the text on small screens. */
const LOW = 0.35;
/** Fireflies come out when the sun is lower than this. */
const TWILIGHT = 0.25;
const FIREFLIES = 12;

/** 1 when the sun is at its highest, 0 at sunrise and sunset, and below 0 at night. */
export function sunHeight(hours: number): number {
	return Math.sin((Math.PI * (hours - SUNRISE)) / (SUNSET - SUNRISE));
}

/** @param horizon Height in px behind which the sun sets. */
export function sunPlace({ text, width }: Stage, height: number, horizon: number) {
	const radius = Math.min(74, width * 0.12);
	const top = NAVIGATION + radius + 8;
	const room = width - text.right;
	if (room >= 2 * radius + 48) {
		return { x: text.right + room / 2, y: horizon - height * (horizon - top), radius };
	}

	// No room beside the text, so it is either above or below it.
	const x = width * 0.78;
	if (height > LOW) {
		const lowest = Math.max(text.top - radius - 12, top);
		return { x, y: lowest - ((height - LOW) / (1 - LOW)) * (lowest - top), radius };
	}
	const highest = Math.min(text.bottom + radius + 12, horizon);
	return { x, y: horizon - (height / LOW) * (horizon - highest), radius };
}

/** The sun, which follows the clock of the visitor, and fireflies in the evening. */
export function createSky(date: Date): Extra {
	const start = date.getHours() + date.getMinutes() / 60;
	let time = 0;
	/** Glides to its place, so it never jumps past the text. */
	let sunY: number | null = null;

	const fireflies = Array.from({ length: FIREFLIES }, () => ({
		x: Math.random(),
		y: Math.random(),
		phaseX: between(0, 6),
		phaseY: between(0, 6),
		pace: between(0.5, 1.1)
	}));

	const heightNow = () => sunHeight((start + time / 3600) % 24);
	const horizonAt = (stage: Stage, x: number) => stage.heightAt(stage.strings.length - 1, x);
	const placeNow = (stage: Stage) => {
		const { x } = sunPlace(stage, 0, 0);
		return sunPlace(stage, heightNow(), horizonAt(stage, x));
	};

	return {
		resize(stage) {
			sunY = placeNow(stage).y;
		},
		step(stage, seconds) {
			time += seconds;
			const { y } = placeNow(stage);
			sunY = sunY === null ? y : sunY + (y - sunY) * (1 - Math.exp(-1.5 * seconds));
		},
		drawBehind(ctx, stage) {
			const { x, y: target, radius } = placeNow(stage);
			const y = sunY ?? target;
			if (y - radius > stage.height) return;

			const dusk = clamp((LOW - heightNow()) / 0.3, 0, 1);
			const color = DAY.map((value, i) => Math.round(value + (DUSK[i] - value) * dusk));

			ctx.save();
			// It goes down exactly behind the lowest string.
			ctx.beginPath();
			ctx.moveTo(0, 0);
			for (let at = 0; at < stage.width + 8; at += 8) ctx.lineTo(at, horizonAt(stage, at));
			ctx.lineTo(stage.width, 0);
			ctx.clip();
			ctx.globalAlpha = 0.9 * clamp((distanceToText(stage, x, y) - radius) / 12, 0.15, 1);
			ctx.fillStyle = `rgb(${color.join(' ')})`;
			ctx.beginPath();
			ctx.arc(x, y, radius, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		},
		draw(ctx, stage) {
			const twilight = clamp((TWILIGHT - heightNow()) / TWILIGHT, 0, 1);
			if (twilight === 0) return;

			const { width, height, text } = stage;
			const top = text.bottom + 30;
			ctx.save();
			ctx.fillStyle = '#d99a1c';
			for (const { x, y, phaseX, phaseY, pace } of fireflies) {
				const atX = (x + Math.sin(time * 0.25 * pace + phaseX) * 0.05) * width;
				const atY = top + (y + Math.sin(time * 0.4 * pace + phaseY) * 0.08) * (height * 0.95 - top);
				const glow =
					Math.max(0, Math.sin(time * pace * 1.6 + phaseY)) *
					twilight *
					visibilityAt(stage, atX, atY);
				for (const [radius, strength] of [
					[8, 0.2],
					[2, 1]
				]) {
					ctx.globalAlpha = glow * strength;
					ctx.beginPath();
					ctx.arc(atX, atY, radius, 0, Math.PI * 2);
					ctx.fill();
				}
			}
			ctx.restore();
		}
	};
}

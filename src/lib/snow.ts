export interface Flake {
	x: number;
	y: number;
	radius: number;
	alpha: number;
	/** Downward speed in px/s. */
	fall: number;
	/** Extra velocity from the pointer in px/s; fades out over time. */
	pushX: number;
	pushY: number;
	/** Sideways drift: amplitude in px/s, plus the current angle. */
	sway: number;
	phase: number;
}

/** Pointer position in px, with its velocity in px/s. */
export interface Wind {
	x: number;
	y: number;
	vx: number;
	vy: number;
}

const PX_PER_FLAKE = 9000;
const MAX_FLAKES = 180;
const MAX_STEP = 0.05;
const WIND_RADIUS = 130;
const MAX_WIND = 900;
const PUSH_FADE = 1.6;

/** 1 December up to and including 6 January, in the visitor's own timezone. */
export function isSnowSeason(date: Date): boolean {
	return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);
}

export function createFlakes(width: number, height: number, random = Math.random): Flake[] {
	const count = Math.min(MAX_FLAKES, Math.round((width * height) / PX_PER_FLAKE));

	return Array.from({ length: count }, () => {
		// Large flakes read as closer: they fall faster and are more visible.
		const depth = random();
		return {
			x: random() * width,
			y: random() * height,
			radius: 1 + depth * 2,
			alpha: 0.2 + depth * 0.3,
			fall: 14 + depth * 26,
			pushX: 0,
			pushY: 0,
			sway: 4 + random() * 8,
			phase: random() * Math.PI * 2
		};
	});
}

/** Decides whether a flake that fell from a height to where it is now has landed on something. */
export type Land = (flake: Flake, fromY: number) => boolean;

/** Moves every flake forward by `seconds`, mutating them in place. */
export function stepFlakes(
	flakes: Flake[],
	seconds: number,
	width: number,
	height: number,
	wind: Wind | null,
	land?: Land
): void {
	// Capped so flakes don't jump after the tab has been in the background.
	const dt = Math.min(Math.max(seconds, 0), MAX_STEP);
	const fade = Math.exp(-PUSH_FADE * dt);
	const speed = wind ? Math.min(Math.hypot(wind.vx, wind.vy), MAX_WIND) : 0;

	for (const flake of flakes) {
		if (wind && speed > 0) {
			const dx = flake.x - wind.x;
			const dy = flake.y - wind.y;
			const distance = Math.hypot(dx, dy);

			if (distance < WIND_RADIUS) {
				const strength = (1 - distance / WIND_RADIUS) ** 2 * speed * dt * 4;
				const away = distance || 1;
				const travel = Math.hypot(wind.vx, wind.vy);
				flake.pushX += (dx / away + (wind.vx / travel) * 0.6) * strength;
				flake.pushY += (dy / away + (wind.vy / travel) * 0.6) * strength;
			}
		}

		const fromY = flake.y;
		flake.phase += dt * 0.8;
		flake.x += (Math.sin(flake.phase) * flake.sway + flake.pushX) * dt;
		flake.y += (flake.fall + flake.pushY) * dt;
		flake.pushX *= fade;
		flake.pushY *= fade;

		const { radius } = flake;
		if (land?.(flake, fromY)) {
			// It stays behind; a new one starts falling somewhere else.
			flake.y = -radius;
			flake.x = Math.random() * width;
		}
		if (flake.y > height + radius || flake.y < -radius) flake.y = -radius;
		if (flake.x > width + radius) flake.x = -radius;
		else if (flake.x < -radius) flake.x = width + radius;
	}
}

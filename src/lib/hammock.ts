import type { Extra, Stage } from './extra';
import { drawSeated } from './walker';

const MAX_SLACK = 64;
/** Seconds he stays awake. */
const AWAKE = 2.6;
/** A tap while he already sways more than this wakes him up. */
const ROCKING = 6;

/** Too hot to walk: the strings hang slack, and the walker sleeps in them. */
export function createHammock(): Extra & { readonly sway: number; readonly awake: number } {
	let time = 0;
	/** Sideways distance in px. Only visitors make him sway. */
	let sway = 0;
	let velocity = 0;
	let awake = 0;

	const place = (stage: Stage) => {
		const x = stage.width / 2 + sway * 0.9;
		return { x, y: stage.heightAt(0, x) };
	};

	return {
		replacesWalker: true,
		pitch: 0.42,
		get sway() {
			return sway;
		},
		get awake() {
			return awake;
		},
		droopAt({ width, height }, x) {
			const t = Math.min(Math.max(x / width, 0), 1);
			const slack = Math.min(MAX_SLACK, height * 0.085);
			return slack * 4 * t * (1 - t) + sway * Math.sin(Math.PI * 2 * t) * 0.35;
		},
		step(_, seconds) {
			time += seconds;
			awake = Math.max(0, awake - seconds);
			velocity -= (11 * sway + 0.75 * velocity) * seconds;
			sway += velocity * seconds;
			if (Math.abs(sway) < 0.1 && Math.abs(velocity) < 0.3) sway = velocity = 0;
		},
		plucked({ width }, _, x) {
			velocity += x < width / 2 ? 22 : -22;
		},
		tap(stage, x, y) {
			const him = place(stage);
			if (Math.hypot(x - him.x + 4, y - him.y + 8) > 38) return false;
			if (Math.abs(sway) > ROCKING || awake > 0) awake = AWAKE;
			velocity += x < him.x ? 75 : -75;
			return true;
		},
		draw(ctx, stage) {
			const { x, y } = place(stage);
			ctx.strokeStyle = ctx.fillStyle = stage.ink;
			if (awake > 0) drawSeated(ctx, x, y, time, awake > 0.5);
			else drawSleeper(ctx, x, y, time, sway);
		}
	};
}

function drawSleeper(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	time: number,
	sway: number
) {
	const line = (...points: [number, number][]) => {
		ctx.beginPath();
		for (const [x, y] of points) ctx.lineTo(x, y);
		ctx.stroke();
	};
	const dot = (x: number, y: number, radius: number) => {
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, Math.PI * 2);
		ctx.fill();
	};
	const dangle = Math.sin(time * 1.2) * 2 + sway * 0.1;

	ctx.save();
	ctx.translate(x, y - 3);
	ctx.save();
	ctx.rotate(sway * 0.008);
	ctx.lineWidth = 1.7;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';

	// A belly that breathes
	ctx.beginPath();
	ctx.moveTo(-15, -4);
	ctx.quadraticCurveTo(-7, -4.5 - Math.sin(time * 1.5) * 0.7, 2, -1);
	ctx.stroke();
	// One knee up, the other leg over the string, and the hands behind the head
	line([2, -1], [10, -12], [17, 0], [20, -1]);
	line([2, -1], [13, 0], [15 + dangle, 13], [18 + dangle, 13]);
	line([-15, -4], [-20, 1], [-27, -2]);
	dot(-22, -7, 5.5);
	// Curls
	dot(-27, -9, 2.6);
	dot(-27.5, -5, 2.6);
	dot(-25, -12, 2.6);
	dot(-20.5, -13, 2.6);

	// Straw hat
	ctx.fillStyle = '#e3cf9b';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.ellipse(-20.5, -10.5, 9.5, 2.8, 0.35, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.ellipse(-19.4, -13, 4.8, 4, 0.35, Math.PI, 0);
	ctx.fill();
	ctx.stroke();
	ctx.restore();

	ctx.fillStyle = '#77736a';
	for (let i = 0; i < 3; i++) {
		const t = (time * 0.28 + 0.15 + i / 3) % 1;
		ctx.globalAlpha = Math.sin(Math.PI * t) * 0.8;
		ctx.font = `italic ${11 + t * 9}px 'Newsreader Variable', serif`;
		ctx.fillText('z', -26 - t * 26 + Math.sin(t * 9) * 4, -19 - t * 50);
	}
	ctx.restore();
}

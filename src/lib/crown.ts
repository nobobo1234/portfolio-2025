import type { Extra } from './extra';
import { leanOf } from './walker';

const GRAVITY = 620;
/** It leaves his head a bit faster than he leaves the string. */
const TOSS = 1.22;
const SHAPE = [
	[-6.5, 2.5],
	[-7.5, -7],
	[-3.4, -2.8],
	[0, -9],
	[3.4, -2.8],
	[7.5, -7],
	[6.5, 2.5]
];

/** A loose crown for King's Day, which comes down a little later than he does after a jump. */
export function createCrown(): Extra & { readonly lift: number } {
	/** Height that the crown has with his feet at the same height, down is positive. */
	let height = 0;
	let velocity = 0;
	let lift = 0;

	return {
		/** How far it is above his head. */
		get lift() {
			return lift;
		},
		step({ walker }, seconds) {
			if (!walker) return;
			velocity += GRAVITY * seconds;
			height += velocity * seconds;
			if (height >= walker.feet) {
				height = walker.feet;
				velocity = walker.airborne ? walker.velocity * TOSS : 0;
			}
			lift = walker.feet - height;
		},
		draw(ctx, { strings, walker }) {
			if (!walker) return;
			ctx.save();
			ctx.translate(walker.x, strings[0].y + walker.feet);
			ctx.scale(walker.direction, 1);
			ctx.rotate(leanOf(walker));
			ctx.translate(2.4, -48.5 - lift);
			ctx.rotate(0.1 - lift * 0.012);
			ctx.fillStyle = '#ef7d14';
			ctx.beginPath();
			for (const [x, y] of SHAPE) ctx.lineTo(x, y);
			ctx.fill();
			ctx.restore();
		}
	};
}

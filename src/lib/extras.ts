import { createBalloon } from './balloon';
import { createBirds } from './birds';
import { createCrown } from './crown';
import type { Extra } from './extra';
import { createHammock } from './hammock';
import { createLeaves } from './leaves';
import type { ExtraName } from './season';
import { createSky } from './sky';

const CREATE: Record<ExtraName, (date: Date) => Extra> = {
	birds: createBirds,
	crown: createCrown,
	sky: createSky,
	hammock: createHammock,
	leaves: createLeaves,
	balloon: createBalloon
};

export function createExtras(names: ExtraName[], date: Date): Extra[] {
	return names.map((name) => CREATE[name](date));
}

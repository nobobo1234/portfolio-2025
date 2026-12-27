import { isSnowSeason } from './snow';

/** Noah's birthday, on which the walker gets a balloon. */
const BIRTHDAY = { month: 2, day: 25 };

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

/** What is added to the strings and the walker in the hero. Snow and fireworks take care of themselves. */
export type ExtraName = 'birds' | 'crown' | 'sky' | 'hammock' | 'leaves' | 'balloon';

/** The season on the site. After the snow has gone there is none until March. */
export function seasonOf(date: Date): Season | null {
	if (isSnowSeason(date)) return 'winter';
	const month = date.getMonth() + 1;
	if (month < 3) return null;
	if (month < 6) return 'spring';
	return month < 9 ? 'summer' : 'autumn';
}

/** 27 April, or the day before when that is a Sunday. */
export function isKingsDay(date: Date): boolean {
	const sunday = new Date(date.getFullYear(), 3, 27).getDay() === 0;
	return date.getMonth() === 3 && date.getDate() === (sunday ? 26 : 27);
}

export function isBirthday(date: Date): boolean {
	return date.getMonth() + 1 === BIRTHDAY.month && date.getDate() === BIRTHDAY.day;
}

export function extrasOn(date: Date): ExtraName[] {
	if (isBirthday(date)) return ['balloon'];
	switch (seasonOf(date)) {
		case 'spring':
			return isKingsDay(date) ? ['birds', 'crown'] : ['birds'];
		case 'summer':
			return ['sky', 'hammock'];
		case 'autumn':
			return ['leaves'];
		default:
			return [];
	}
}

/**
 * The day it is for the visitor, on which the seasonal extras depend. Only call it in the browser,
 * since the server can be in another time zone. Add `?day=12-31` (month-day) to the address to see
 * the site as it is on that day.
 */
export function today(now = new Date(), search = location.search): Date {
	const match = /^(\d{1,2})-(\d{1,2})$/.exec(new URLSearchParams(search).get('day') ?? '');
	if (!match) return now;

	const [month, day] = [Number(match[1]) - 1, Number(match[2])];
	const passed = month < now.getMonth() || (month === now.getMonth() && day < now.getDate());
	const date = new Date(now.getFullYear() + (passed ? 1 : 0), month, day, 12);
	// Days that don't exist roll over to another date.
	return date.getMonth() === month && date.getDate() === day ? date : now;
}

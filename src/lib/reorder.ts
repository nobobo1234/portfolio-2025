/** Returns a copy of the list with one item moved to another index. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
	const copy = [...list];
	const [item] = copy.splice(from, 1);
	copy.splice(to, 0, item);
	return copy;
}

/** The index where a row ends up after being dragged `distance` px in a list of equal rows. */
export function dropIndex(
	from: number,
	distance: number,
	rowHeight: number,
	count: number
): number {
	const target = from + Math.round(distance / rowHeight);
	return Math.min(Math.max(target, 0), count - 1);
}

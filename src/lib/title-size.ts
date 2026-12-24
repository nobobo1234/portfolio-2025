export type TitleSize = 'short' | 'medium' | 'long';

/** Picks a title size by its longest word, since that word decides whether it fits on one line. */
export function titleSize(title: string): TitleSize {
	const longest = Math.max(...title.split(/[\s\-–—/]+/).map((word) => word.length));
	if (longest <= 9) return 'short';
	return longest <= 12 ? 'medium' : 'long';
}

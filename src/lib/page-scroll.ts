import { getContext, setContext } from 'svelte';

type ScrollTo = (top: number) => void;

const KEY = Symbol('page-scroll');

/** Lets components scroll the page along with the smooth scrolling of the layout. */
export function providePageScroll(scrollTo: ScrollTo): void {
	setContext(KEY, scrollTo);
}

export function usePageScroll(): ScrollTo {
	return getContext<ScrollTo>(KEY);
}

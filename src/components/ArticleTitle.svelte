<script lang="ts">
	import TitleString from './TitleString.svelte';
	import { buildPostTransitionClasses } from '$lib/view-transition';

	interface Props {
		title: string;
		slug: string;
		date: string;
		minutes: number;
		/** Length of the string, as a share of that of the longest post. */
		length: number;
	}

	let { title, slug, date, minutes, length }: Props = $props();
	let transitionClasses = $derived(buildPostTransitionClasses(slug));
	let string: TitleString;

	function handleClick(e: MouseEvent & { currentTarget: HTMLAnchorElement }) {
		document.documentElement.style.setProperty('--click-x', `${e.clientX}px`);
		document.documentElement.style.setProperty('--click-y', `${e.clientY}px`);
	}

	// Set from here, because the content security policy blocks style attributes from the server.
	function setLength(node: HTMLElement) {
		$effect(() => node.style.setProperty('--length', String(length)));
	}
</script>

<a
	href="/blog/{slug}"
	class="article"
	data-sveltekit-preload-data="hover"
	onclick={handleClick}
	onpointerenter={() => string.sound()}
>
	<h2 class="article__title {transitionClasses.titleClass}">{title}</h2>
	<span class="article__line">
		<span class="article__string" use:setLength>
			<!-- Like on a real guitar, a shorter string vibrates faster -->
			<TitleString bind:this={string} frequency={Math.min(4.2 / Math.sqrt(length), 9)} />
		</span>
		<span class="article__meta">
			{minutes} min · <span class={transitionClasses.dateClass}>{date}</span>
		</span>
	</span>
</a>

<style lang="scss">
	.article {
		display: block;
		color: inherit;
		text-decoration: none;

		&:not(:last-of-type) {
			margin-bottom: 1.2rem;
		}
	}

	.article__title {
		width: fit-content;
		font-weight: bold;
		font-size: 3rem;
		line-height: 1.1;
		word-break: break-word;
		hyphens: auto;
		transition: opacity 0.2s ease;
		@media (max-width: 768px) {
			font-size: 2rem;
		}
	}

	.article:hover .article__title {
		opacity: 0.8;
	}

	.article__line {
		--string-color: #aaa59a;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		/* The canvas is higher than the string, to leave room for its movement */
		margin-top: -0.6rem;
	}

	.article__string {
		/* Leaves room for the text next to it, clear of the floating menu */
		width: calc((100% - 12.5rem) * var(--length, 1));
		@media (max-width: 768px) {
			width: calc((100% - 9.5rem) * var(--length, 1));
		}
	}

	.article__meta {
		flex: none;
		font-size: 1rem;
		color: #aaa59a;
	}
</style>

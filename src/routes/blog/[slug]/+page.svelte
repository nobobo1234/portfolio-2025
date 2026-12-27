<script lang="ts">
	import CloseButton from '$components/CloseButton.svelte';
	import ReadingCompanion from '$components/ReadingCompanion.svelte';
	import { buildPostTransitionClasses } from '$lib/view-transition';
	import type { PageProps } from './$types';

	const { data, params }: PageProps = $props();

	const slug = $derived(params?.slug ?? '');
	const transitionClasses = $derived(buildPostTransitionClasses(slug));

	let article = $state<HTMLElement>();

	const safeJsonLd = (obj: unknown) =>
		JSON.stringify(obj).replace(/<\/script>/gi, '<\\/script>');

	function formatDate(date: Date | string): string {
		return new Date(date).toLocaleDateString('en-GB', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>{data.post.title} — Noah van Boven</title>
	<meta name="description" content={data.post.description} />
	<meta property="og:title" content={data.post.title} />
	<meta property="og:description" content={data.post.description} />
	<meta property="og:type" content="article" />
	<meta property="article:published_time" content={data.post.publishedAtIso} />
	<meta name="twitter:title" content={data.post.title} />
	<meta name="twitter:description" content={data.post.description} />
	{@html `<script type="application/ld+json">${safeJsonLd({
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: data.post.title,
		datePublished: data.post.publishedAtIso,
		author: { '@type': 'Person', name: 'Noah van Boven' },
		description: data.post.description
	})}</script>`}
</svelte:head>

<div class="blog-post">
	<CloseButton />
	<header class="blog-header">
		<h1 class={transitionClasses.titleClass}>{data.post.title}</h1>
		<p class="meta">
			{data.post.minutes} min ·
			<span class={transitionClasses.dateClass}>{formatDate(data.post.publishedAt)}</span>
		</p>
	</header>

	<article class="content" bind:this={article}>
		{@html data.post.contentHtml}
	</article>

	<footer class="end">
		<!-- Every piece starts over: the walker, the time and the last line -->
		{#key slug}
			<ReadingCompanion {article} minutes={data.post.minutes} />
		{/key}
		{#if data.next}
			<a class="next" href="/blog/{data.next.slug}">
				<small>next up</small>
				<span class={buildPostTransitionClasses(data.next.slug).titleClass}>{data.next.title}</span>
				→
			</a>
		{:else}
			<a class="next" href="/">
				<small>nothing else to read yet</small>
				Back to the start →
			</a>
		{/if}
	</footer>
</div>

<style lang="scss">
	.blog-post {
		min-height: 100vh;
		background-color: var(--color-bg-dark);
		color: white;
		padding: 10rem var(--page-padding);
		width: 100%;
		--close-color: white;
		--close-top: 6rem;
	}

	.blog-header {
		margin-bottom: 6rem;

		h1 {
			font-size: 6rem;
			font-weight: bold;
			line-height: 1.1;
			margin-bottom: 2rem;

            word-wrap: break-word;
            word-break: break-word;
            hyphens: auto;

			/* Responsive size */
			@media (max-width: 768px) {
				font-size: 3.5rem;
			}
		}

		.meta {
			font-size: 1.4rem;
			color: #9ca3af;
			font-family: var(--font-sans-serif);
		}

		/* A transition can only pick up something that is a box of its own. */
		.meta span {
			display: inline-block;
		}
	}

	.end {
		max-width: 80rem;
		margin-top: 5rem;
	}

	.next {
		display: block;
		width: fit-content;
		margin-top: 2rem;
		font-size: 2rem;
		font-weight: 700;
		line-height: 1.2;
		color: white;
		text-decoration: none;
		transition: opacity 0.2s ease;

		&:hover {
			opacity: 0.8;
		}

		small {
			display: block;
			margin-bottom: 0.2rem;
			font-size: 1.2rem;
			font-weight: 400;
			font-style: italic;
			color: #aaa59a;
		}

		@media (max-width: 768px) {
			font-size: 1.5rem;
		}
	}

	.content {
		font-size: 2rem;
		line-height: 1.6;
		max-width: 80rem;

		:global(p) {
			margin-bottom: 2rem;
		}

		:global(h2) {
			font-size: 3rem;
			font-weight: 700;
			margin: 3rem 0 1.5rem;
			line-height: 1.2;
		}

		:global(h3) {
			font-size: 2.4rem;
			font-weight: 600;
			margin: 2.5rem 0 1rem;
			line-height: 1.2;
		}

		:global(ul),
		:global(ol) {
			padding-left: 2.5rem;
			margin-bottom: 2rem;
		}

		:global(ul) {
			list-style: disc;
		}

		:global(ol) {
			list-style: decimal;
		}

		:global(li) {
			margin-bottom: 0.5rem;
		}

		:global(li > p) {
			margin-bottom: 0.5rem;
		}

		:global(img) {
			max-width: 100%;
			border-radius: 0.5rem;
			margin: 2rem 0;
			display: block;
		}

		:global(blockquote) {
			border-left: 4px solid #4b5563;
			padding-left: 1.5rem;
			margin: 2rem 0;
			color: #9ca3af;
			font-style: italic;
		}

		:global(pre) {
			background: #1f2937;
			border-radius: 0.5rem;
			padding: 1.5rem;
			overflow-x: auto;
			margin-bottom: 2rem;
			font-size: 1.4rem;
		}

		:global(code) {
			background: rgba(255, 255, 255, 0.1);
			border-radius: 0.25rem;
			padding: 0.1em 0.35em;
			font-size: 0.9em;
		}

		:global(pre code) {
			background: none;
			padding: 0;
			font-size: inherit;
		}

		:global(a) {
			color: white;
			text-underline-offset: 3px;
			/* Keeps a link clear of the string at the bottom when you tab to it. */
			scroll-margin-bottom: 11rem;
		}

		:global(hr) {
			border: none;
			border-top: 1px solid #374151;
			margin: 3rem 0;
		}

		@media (max-width: 768px) {
			font-size: 1.2rem;

			:global(h2) { font-size: 2rem; }
			:global(h3) { font-size: 1.6rem; }
			:global(pre) { font-size: 1rem; }
		}
	}
</style>

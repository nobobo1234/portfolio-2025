<script lang="ts">
	import { buildProjectTransitionClasses } from '$lib/view-transition';
	import type { PageProps } from './$types';
	import CloseButton from '$components/CloseButton.svelte';
	import Clothesline from '$components/Clothesline.svelte';
	import { externalUrl, linerNotes } from '$lib/liner-notes';
	import { titleSize } from '$lib/title-size';

	const { data, params }: PageProps = $props();

	const slug = $derived(params.slug);
	const transitionClasses = $derived(buildProjectTransitionClasses(slug));
	const project = $derived(data.project);
	const notes = $derived(linerNotes(project));
	const siteUrl = $derived(externalUrl(project.demoUrl));
	const githubUrl = $derived(externalUrl(project.githubUrl));

	const safeJsonLd = (obj: unknown) =>
		JSON.stringify(obj).replace(/<\/script>/gi, '<\\/script>');
</script>

<svelte:head>
	<title>{project.name} — Noah van Boven</title>
	<meta name="description" content={project.subtitle} />
	<meta property="og:title" content={project.name} />
	<meta property="og:description" content={project.subtitle} />
	<meta property="og:type" content="website" />
	{#if project.img}
		<meta property="og:image" content={project.img} />
		<meta name="twitter:image" content={project.img} />
	{/if}
	<meta name="twitter:title" content={project.name} />
	<meta name="twitter:description" content={project.subtitle} />
	{@html `<script type="application/ld+json">${safeJsonLd({
		'@context': 'https://schema.org',
		'@type': 'SoftwareApplication',
		name: project.name,
		description: project.subtitle,
		url: project.demoUrl,
		author: { '@type': 'Person', name: 'Noah van Boven' }
	})}</script>`}
</svelte:head>

<div class="project-page">
	{#if project.img}
		{#key slug}
			<Clothesline
				src={project.img}
				alt="Screenshot of {project.name}"
				focus={project.focus}
			/>
		{/key}
	{/if}

	<div class="content-container" class:without-picture={!project.img}>
		<CloseButton />

		<header class="project-header">
			<h1 class="{transitionClasses.titleClass} title--{titleSize(project.name)}">
				{project.name}
			</h1>
			<p class={transitionClasses.subtitleClass}>{project.subtitle}</p>
		</header>

		<div class="project-body">
			{#if project.contentHtml}
				<div class="rich-content">{@html project.contentHtml}</div>
			{/if}
			<aside class="liner-notes" aria-label="Credits">
				{#each notes as sentence, i (i)}
					<p>
						{#each sentence as part, j (j)}{#if part.fact}<b>{part.text}</b
								>{:else}{part.text}{/if}{/each}
					</p>
				{/each}
				{#if siteUrl}
					<a href={siteUrl} target="_blank" rel="noopener noreferrer">
						Visit the site <span aria-hidden="true">→</span>
					</a>
				{/if}
				{#if githubUrl && githubUrl !== siteUrl}
					<a href={githubUrl} target="_blank" rel="noopener noreferrer">
						Read the code on GitHub <span aria-hidden="true">→</span>
					</a>
				{/if}
			</aside>
		</div>
	</div>
</div>

<style lang="scss">
	.project-page {
		width: 100%;
		min-height: 100vh;
		background-color: var(--color-bg);
		position: relative;
	}

	.content-container {
		max-width: 120rem;
		margin: 0 auto;
		padding: 0 3rem 8rem;
		position: relative;
		--close-top: 0.5rem;

		@media only screen and (max-width: 768px) {
			padding: 0 1.5rem 5rem;
			--close-top: 0;
			--close-right: 1.2rem;
		}
	}

	.without-picture {
		padding-top: 9rem;
		--close-top: 9.5rem;
	}

	.project-header {
		/* Keeps long titles clear of the close button */
		padding-right: 5rem;
		margin-bottom: 3.5rem;

		@media (max-width: 768px) {
			padding-right: 3.5rem;
			margin-bottom: 2.5rem;
		}

		h1 {
			width: fit-content;
			max-width: 100%;
			font-size: 6rem;
			line-height: 1;
			letter-spacing: -0.02em;
			text-wrap: balance;
			overflow-wrap: break-word;

			@media (max-width: 768px) {
				font-size: 3.2rem;
			}
		}

		.title--medium {
			@media (max-width: 768px) {
				font-size: 2.6rem;
			}
		}

		.title--long {
			font-size: 4.8rem;

			@media (max-width: 768px) {
				/* Fits a word of seventeen letters beside the close button */
				font-size: min(2.1rem, (100vw - 6.5rem) / 8.8);
			}
		}

		p {
			width: fit-content;
			max-width: 60rem;
			margin-top: 1rem;
			font-size: 1.9rem;
			line-height: 1.3;
			font-style: italic;
			color: #77736a;
			text-wrap: balance;

			@media (max-width: 768px) {
				font-size: 1.35rem;
			}
		}
	}

	.project-body {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 3rem 5rem;
	}

	/* Like the back of a record sleeve */
	.liner-notes {
		flex: 0 1 19rem;
		min-width: 0;
		padding-top: 1.1rem;
		border-top: 1px solid #cfcabd;
		font-size: 1.15rem;
		line-height: 1.55;
		color: #77736a;

		@media (max-width: 900px) {
			flex-basis: 100%;
		}

		p {
			margin-bottom: 1rem;
			overflow-wrap: break-word;
		}

		b {
			font-weight: 500;
			color: var(--color-text);
		}

		a {
			display: block;
			width: fit-content;
			padding: 0.2rem 0;
			font-size: 1.4rem;
			font-style: italic;
			color: var(--color-text);
			text-decoration: none;

			&:hover,
			&:focus-visible {
				text-decoration: underline;
				text-decoration-thickness: 1px;
				text-underline-offset: 0.2em;
			}

			span {
				font-style: normal;
			}
		}
	}

	.rich-content {
		font-family: var(--font-serif);
		font-size: 1.7rem;
		line-height: 1.65;
		flex: 1 1 30rem;
		min-width: 0;
		max-width: 52rem;
		color: var(--color-text);

		@media (max-width: 768px) {
			flex-basis: 100%;
			font-size: 1.25rem;
		}

		:global(p) { margin-bottom: 1.5em; }
		:global(h1) { font-size: 3rem; font-weight: 700; margin: 1.5em 0 0.5em; }
		:global(h2) { font-size: 2.4rem; font-weight: 700; margin: 1.5em 0 0.5em; }
		:global(h3) { font-size: 2rem; font-weight: 600; margin: 1.2em 0 0.4em; }
		:global(h4) { font-size: 1.7rem; font-weight: 600; margin: 1em 0 0.4em; }
		:global(h5) { font-size: 1.7rem; font-weight: 600; margin: 1em 0 0.4em; }
		:global(h6) { font-size: 1.7rem; font-weight: 600; margin: 1em 0 0.4em; }
		:global(ul) { list-style: disc; padding-left: 2em; margin-bottom: 1.5em; }
		:global(ol) { list-style: decimal; padding-left: 2em; margin-bottom: 1.5em; }
		:global(li) { margin-bottom: 0.4em; }
		:global(blockquote) {
			border-left: 3px solid color-mix(in srgb, var(--color-text) 25%, white);
			padding-left: 1.5em;
			margin: 1.5em 0;
			font-style: italic;
			color: color-mix(in srgb, var(--color-text) 70%, white);
		}
		:global(pre) {
			background: color-mix(in srgb, var(--color-text) 6%, white);
			border-radius: 0.5rem;
			padding: 1.2em 1.5em;
			overflow-x: auto;
			margin-bottom: 1.5em;
			font-size: 1.4rem;
		}
		:global(code) {
			font-family: var(--font-mono, monospace);
			font-size: 0.9em;
			background: color-mix(in srgb, var(--color-text) 8%, white);
			padding: 0.15em 0.4em;
			border-radius: 0.25rem;
		}
		:global(pre code) { background: none; padding: 0; }
		:global(hr) { border: none; border-top: 1px solid #ddd; margin: 2.5em 0; }
		:global(strong) { font-weight: 700; }
		:global(em) { font-style: italic; }
		:global(u) { text-decoration: underline; text-underline-offset: 3px; }
		:global(s) { text-decoration: line-through; }
		:global(a) { color: var(--color-text); text-decoration: underline; }
		:global(a:hover) { opacity: 0.7; }
	}
</style>

<script lang="ts">
	import TitleString from './TitleString.svelte';
	import { aniFrom, slideFrom } from '$lib/animate';
	import { titleSize } from '$lib/title-size';
	import { buildProjectTransitionClasses } from '$lib/view-transition';

	interface Props {
		name: string;
		subtitle: string;
		year: string | number;
		type: string;
		img: string;
		/** Side of the image that stays in view when it is cropped: left, center or right. */
		focus: string;
		slug: string;
		/** Position in the list; decides the side of the image. */
		index: number;
	}

	let { name, subtitle, year, type, img, focus, slug, index }: Props = $props();
	let flipped = $derived(index % 2 === 1);
	let transitionClasses = $derived(buildProjectTransitionClasses(slug));
	let string: TitleString;

	function handleClick(e: MouseEvent & { currentTarget: HTMLAnchorElement }) {
		document.documentElement.style.setProperty('--click-x', `${e.clientX}px`);
		document.documentElement.style.setProperty('--click-y', `${e.clientY}px`);
	}
</script>

<article class="project" class:project--flipped={flipped} onpointerenter={() => string.sound()}>
	<div
		class="project__image"
		use:aniFrom={{ opacity: 0, y: 40, duration: 1, scrollTrigger: { start: 'top 80%' } }}
	>
		<img
			class="project__img project__img--{focus}"
			src={img}
			alt={`Screenshot: ${name}`}
			use:slideFrom={flipped ? -8 : 8}
		/>
	</div>

	<div class="project__heading">
		<h2 class={`project__title project__title--${titleSize(name)} ${transitionClasses.titleClass}`}>
			{name}
		</h2>
	</div>

	<div class="project__string">
		<TitleString bind:this={string} />
	</div>

	<div class="project__details">
		<p class={`project__subtitle ${transitionClasses.subtitleClass}`}>{subtitle}</p>
		<p class="project__type">{year} – {type}</p>
		<a
			href={`/project/${slug}`}
			class="project__see-more"
			aria-label={`See more about ${name}`}
			onclick={handleClick}
			data-sveltekit-preload-data="hover"
		>
			See more <span class="arrow">&rightarrow;</span>
		</a>
	</div>
</article>

<style lang="scss">
	.project {
		/* From the content to the edge of the screen; the layout clips what a scrollbar covers */
		--bleed: calc((100vw - 100%) / 2);
		position: relative;
		width: 100%;
		/* Lets the title size follow the width of the content */
		container-type: inline-size;
	}

	.project__image {
		width: calc(74% + var(--bleed));
		margin-left: 26%;
		.project--flipped & {
			margin-left: calc(-1 * var(--bleed));
		}
		@media (max-width: 768px) {
			width: calc(100% - 1.5rem + var(--bleed));
			margin-left: 1.5rem;
		}
	}

	.project__img {
		display: block;
		width: 100%;
		aspect-ratio: 7 / 4;
		max-height: 80vh;
		object-fit: cover;
		object-position: top;
		/* Keeps light screenshots from blending into the background */
		box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.08);
		@media (max-width: 768px) {
			aspect-ratio: 4 / 3;
		}
	}
	.project__img--left {
		object-position: left top;
	}
	.project__img--right {
		object-position: right top;
	}

	/* Cuts a corner out of the image for the title */
	.project__heading {
		position: relative;
		width: fit-content;
		max-width: 62%;
		margin-top: -6.2rem;
		padding: 1.6rem 2.2rem 0 0;
		background: var(--color-bg);
		.project--flipped & {
			min-width: 33%;
			margin-left: auto;
			padding: 1.6rem 0 0 2.2rem;
		}
		@media (max-width: 768px) {
			max-width: 100%;
			margin-top: -2.6rem;
			padding: 0.9rem 1rem 0 0;
			.project--flipped & {
				min-width: 0;
				padding: 0.9rem 0 0 1rem;
			}
		}
	}

	.project__title {
		width: fit-content;
		font-family: var(--font-serif);
		font-weight: bold;
		font-size: min(5.6rem, 8.5cqi);
		line-height: 1;
		letter-spacing: -0.02em;
		overflow-wrap: anywhere;
		@media (max-width: 768px) {
			font-size: 2.9rem;
		}
	}
	.project__title--long {
		font-size: min(5.6rem, 6.2cqi);
		@media (max-width: 768px) {
			font-size: min(2.9rem, 10.4cqi);
		}
	}

	.project__string {
		width: 100vw;
		margin-left: calc(-1 * var(--bleed));
	}

	.project__details {
		display: grid;
		grid-template-columns: 1fr 1fr auto;
		align-items: baseline;
		gap: 0.5rem 3rem;
		@media (max-width: 768px) {
			grid-template-columns: 1fr;
		}
	}

	.project__subtitle {
		width: fit-content;
		font-size: 1.15rem;
		text-wrap: balance;
	}

	.project__type {
		font-size: 1rem;
		color: #77736a;
	}

	.project__see-more {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--color-text);
		font-family: var(--font-serif);
		font-style: italic;
		font-size: 1.4rem;
		text-decoration: none;

		/* Makes the whole project clickable */
		&::after {
			content: '';
			position: absolute;
			inset: 0;
		}

		.arrow {
			display: inline-block;
			font-style: normal;
			transition: transform 0.3s cubic-bezier(0.25, 1, 0.5, 1);
		}
	}

	.project:hover .arrow {
		transform: translateX(5px);
	}
</style>

<script lang="ts">
	import TitleString from './TitleString.svelte';
	import { buildProjectTransitionClasses } from '$lib/view-transition';

	interface Props {
		name: string;
		year: string | number;
		img: string;
		slug: string;
	}

	let { name, year, img, slug }: Props = $props();
	let transitionClasses = $derived(buildProjectTransitionClasses(slug));
	let string: TitleString;
	let seen = $state(false);

	function handleClick(e: MouseEvent & { currentTarget: HTMLAnchorElement }) {
		document.documentElement.style.setProperty('--click-x', `${e.clientX}px`);
		document.documentElement.style.setProperty('--click-y', `${e.clientY}px`);
	}

	/** Without a mouse there is no hover, so the image comes up while scrolling. */
	function watch(node: HTMLElement) {
		const observer = new IntersectionObserver(([entry]) => (seen ||= entry.isIntersecting), {
			rootMargin: '0px 0px -20% 0px'
		});
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}
</script>

<li class="b-side" class:b-side--seen={seen} use:watch onpointerenter={() => string.sound()}>
	<div class="b-side__row">
		<h3 class="b-side__title {transitionClasses.titleClass}">
			<a href="/project/{slug}" onclick={handleClick} data-sveltekit-preload-data="hover">{name}</a>
		</h3>
		<div class="b-side__peek"><img src={img} alt="" loading="lazy" /></div>
		<p class="b-side__year">{year}</p>
	</div>
	<div class="b-side__string"><TitleString bind:this={string} /></div>
</li>

<style lang="scss">
	/* The canvas is higher than the string, to leave room for its movement */
	$string-room: 1.75rem;

	.b-side {
		--bleed: calc((100vw - 100%) / 2);
		position: relative;
		list-style: none;

		/* In front of the strings of its neighbours */
		&:hover,
		&:focus-within {
			z-index: 1;
		}
	}

	.b-side__row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 19rem 6rem;
		align-items: baseline;
		gap: 2rem;
		padding: 1.4rem 0 1rem;
		@media (max-width: 768px) {
			grid-template-columns: minmax(0, 1fr) 7rem;
			gap: 0 1rem;
			min-height: 6.5rem;
			align-content: end;
		}
	}

	.b-side__title {
		width: fit-content;
		font-size: 2.3rem;
		line-height: 1.1;
		overflow-wrap: anywhere;
		transition: transform 0.35s cubic-bezier(0.25, 1, 0.5, 1);
		@media (max-width: 768px) {
			font-size: 1.7rem;
		}

		a {
			color: inherit;
			text-decoration: none;

			/* Makes the whole row clickable */
			&::after {
				content: '';
				position: absolute;
				inset: 0;
			}
		}
	}

	/* A window that ends at the string, so the image seems to come up from behind it */
	.b-side__peek {
		position: relative;
		height: 0;
		align-self: end;

		img {
			position: absolute;
			/* The padding below the title */
			bottom: -1rem;
			width: 100%;
			height: 10.5rem;
			object-fit: cover;
			object-position: top;
			clip-path: inset(-1px -1px calc(100% + 1px) -1px);
			transform: translateY(100%);
			box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.08);
			transition:
				transform 0.55s cubic-bezier(0.2, 0.9, 0.25, 1),
				clip-path 0.55s cubic-bezier(0.2, 0.9, 0.25, 1);
		}
		@media (max-width: 768px) {
			grid-area: 1 / 2 / span 2;

			img {
				height: 5.4rem;
			}
		}
	}

	.b-side__year {
		font-size: 1rem;
		color: #77736a;
		@media (max-width: 768px) {
			margin-top: 0.3rem;
		}
	}

	.b-side__string {
		position: relative;
		width: 100vw;
		margin: (-$string-room) 0 (-$string-room) calc(-1 * var(--bleed));
		pointer-events: none;
	}

	@mixin raised {
		.b-side__peek img {
			clip-path: inset(-1px -1px 14% -1px);
			transform: translateY(14%);
		}
	}

	@media (hover: hover) and (min-width: 769px) {
		.b-side:hover,
		.b-side:focus-within {
			@include raised;

			.b-side__title {
				transform: translateX(0.6rem);
			}
		}
	}

	@media (hover: none), (max-width: 768px) {
		.b-side--seen {
			@include raised;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.b-side__title,
		.b-side__peek img {
			transition: none;
		}
	}
</style>

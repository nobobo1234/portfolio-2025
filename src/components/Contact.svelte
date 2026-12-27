<script lang="ts">
	import ContactString from './ContactString.svelte';
	import { mailLink, mailSubject } from '$lib/name-wave';
	import { playLetter } from '$lib/pluck-sound';

	let { email }: { email: string } = $props();

	let name = $state('');
	let sound = $state(false);
	let audio: AudioContext | undefined;
	let string: ContactString;
	let mail: HTMLAnchorElement;

	function toggleSound() {
		sound = !sound;
		// Browsers only allow sound after a click.
		if (sound) audio ??= new AudioContext();
	}

	function typed(e: Event & { currentTarget: HTMLInputElement }) {
		const longer = e.currentTarget.value.length > name.length;
		name = e.currentTarget.value;
		if (!longer) return;
		string.pluckLetter(name.length);
		if (sound && audio) playLetter(audio, name.slice(-1));
	}
</script>

<h2 class="title">
	Let's make something that sounds like
	<span class="you" class:you--empty={!name}>
		<!-- Gives the field the width of what is typed in it -->
		<span class="you__size" aria-hidden="true">{name || 'you'}</span>
		<input
			class="you__input"
			type="text"
			aria-label="Your name"
			placeholder="you"
			maxlength="20"
			size="1"
			autocomplete="off"
			autocapitalize="words"
			spellcheck="false"
			enterkeyhint="go"
			value={name}
			oninput={typed}
			onkeydown={(e) => e.key === 'Enter' && !e.isComposing && name.trim() && mail.click()}
		/>
	</span>
</h2>

<div class="string"><ContactString bind:this={string} {name} /></div>

<p class="mail"><a bind:this={mail} href={mailLink(email, name)}>{email}</a></p>
<p class="subject" aria-live="polite">{name.trim() ? `“${mailSubject(name)}”` : ''}</p>

<button type="button" class="sound" aria-pressed={sound} onclick={toggleSound}>
	sound: {sound ? 'on' : 'off'}
</button>

<style lang="scss">
	.title {
		font-size: 3.6rem;
		line-height: 1.15;
		@media (max-width: 768px) {
			font-size: 2.2rem;
		}
	}

	.you {
		position: relative;
		display: inline-grid;
		max-width: 100%;
		font-style: italic;
		border-bottom: 2px dotted rgba(255, 255, 255, 0.4);
		transition: border-color 0.2s ease;

		&:hover,
		&:focus-within {
			border-color: white;
		}

		/* A blinking cursor shows that this word can be changed */
		&--empty:not(:focus-within)::after {
			content: '';
			position: absolute;
			top: 15%;
			right: -0.12em;
			width: 2px;
			height: 70%;
			background: currentColor;
			animation: blink 1.1s steps(1) infinite;
		}
	}

	@keyframes blink {
		50% {
			opacity: 0;
		}
	}

	.you__size,
	.you__input {
		grid-area: 1 / 1;
		min-width: 0;
		/* Room for the slant of the last letter */
		padding: 0 0.08em 0 0;
	}

	.you__size {
		overflow: hidden;
		white-space: pre;
		visibility: hidden;
	}

	.you__input {
		width: 100%;
		border: none;
		outline: none;
		background: none;
		color: inherit;
		font: inherit;
		letter-spacing: inherit;

		&::placeholder {
			color: inherit;
			opacity: 1;
		}

		&:focus::placeholder {
			opacity: 0.4;
		}
	}

	.string {
		--bleed: calc((100vw - 100%) / 2);
		width: 100vw;
		margin-left: calc(-1 * var(--bleed));
	}

	.mail {
		font-size: 2.5rem;
		word-break: break-all;
		@media (max-width: 768px) {
			font-size: 1.5rem;
		}

		a {
			color: inherit;
			text-decoration: none;
			border-bottom: 1px solid currentColor;
			padding-bottom: 2px;
			transition: opacity 0.2s ease;

			&:hover {
				opacity: 0.5;
			}
		}
	}

	.subject {
		/* Keeps its place, so nothing moves while typing */
		min-height: 1.5em;
		margin-top: 1rem;
		font-size: 1.2rem;
		font-style: italic;
		color: #aaa59a;
	}

	.sound {
		min-height: 2.75rem;
		padding: 0;
		border: none;
		background: none;
		color: #aaa59a;
		font-family: var(--font-serif);
		font-size: 1rem;
		font-style: italic;
		cursor: pointer;

		&:hover {
			color: white;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.you--empty::after {
			animation: none !important;
		}
	}
</style>

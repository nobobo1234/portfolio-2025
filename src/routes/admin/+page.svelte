<script lang="ts">
	import { enhance } from '$app/forms';
	import ImageUploadModal from '$components/ImageUploadModal.svelte';
	import RichText from '$components/admin/RichText.svelte';
	import SaveBar from '$components/admin/SaveBar.svelte';
	import { AdminForm } from '$lib/admin-form.svelte';
	import type { PageProps } from './$types';

	let { data, form: result }: PageProps = $props();

	const form = new AdminForm();
	let ready = $state(false);
	let showPhotoModal = $state(false);
	let photoUrl = $derived(data.photoUrl ?? '');

	function choosePhoto(url: string) {
		showPhotoModal = false;
		photoUrl = url;
		form.touch();
	}
</script>

<svelte:head>
	<title>Home – Admin</title>
</svelte:head>

<h1 class="admin-title">Home</h1>

<form method="POST" action="?/save" oninput={form.touch} use:enhance={form.submit}>
	<section class="admin-section">
		<h2>Opening</h2>
		<div class="admin-fields">
			<div class="admin-field admin-field--wide">
				<span>
					Opening line
					<span class="admin-hint">(words in italics get an underline when you hover them)</span>
				</span>
				<RichText
					name="startQuoteDoc"
					label="Opening line"
					content={data.startQuoteDocJson}
					tools={['italic']}
					bind:ready
					onchange={form.touch}
				/>
			</div>
			<label class="admin-field admin-field--wide">
				<span>Subtitle</span>
				<input
					type="text"
					name="heroSubtitle"
					value={data.heroSubtitle}
					maxlength={data.heroSubtitleMaxLength}
					required
				/>
			</label>
		</div>
	</section>

	<section class="admin-section">
		<h2>About</h2>
		<div class="about">
			<label class="admin-field">
				<span>Text</span>
				<textarea
					name="aboutSection"
					value={data.aboutSection}
					maxlength={data.aboutSectionMaxLength}
					required
				></textarea>
			</label>
			<div class="admin-field">
				<span>Photo</span>
				<img class="photo" src={photoUrl || '/me.jpeg'} alt="Portrait in the about section" />
				<button
					type="button"
					class="admin-button admin-button--quiet"
					onclick={() => (showPhotoModal = true)}
				>
					Change photo
				</button>
				<input type="hidden" name="photoUrl" value={photoUrl} />
			</div>
		</div>
	</section>

	<section class="admin-section">
		<h2>Contact</h2>
		<label class="admin-field">
			<span>Email address</span>
			<input
				type="email"
				name="contactEmail"
				value={data.contactEmail}
				maxlength={data.contactEmailMaxLength}
				required
			/>
		</label>
	</section>

	<SaveBar {form} {ready} error={result?.error} />
</form>

<!-- Outside the form, because it contains a form of its own -->
{#if showPhotoModal}
	<ImageUploadModal onInsert={choosePhoto} onClose={() => (showPhotoModal = false)} />
{/if}

<style>
	.about {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 12rem;
		align-items: start;
		gap: 1.25rem;
	}

	.photo {
		display: block;
		width: 100%;
		max-width: 12rem;
		aspect-ratio: 3 / 4;
		object-fit: cover;
	}

	@media (max-width: 768px) {
		.about {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>

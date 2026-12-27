<script lang="ts">
	import { enhance } from '$app/forms';
	import { BANNER_FOCUS } from '$lib/banner-focus';
	import { AdminForm } from '$lib/admin-form.svelte';
	import RichText from './RichText.svelte';
	import SaveBar from './SaveBar.svelte';

	interface Props {
		/** Leave out to create a new project. */
		project?: {
			title: string;
			subtitle: string;
			client: string;
			year: string;
			services: string;
			technology: string;
			demoUrl: string;
			githubUrl: string | null;
			bannerImgUrl: string;
			bannerFocus: string;
			featured: boolean;
			content: string;
		};
		error?: string;
	}

	let { project, error }: Props = $props();

	const form = new AdminForm();
	let ready = $state(false);
	let previewUrl = $state('');
	let focus = $derived(project?.bannerFocus ?? 'center');

	function showPreview(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		previewUrl = file ? URL.createObjectURL(file) : '';
	}

	let banner = $derived(previewUrl || project?.bannerImgUrl);
</script>

{#snippet field(
	name: string,
	label: string,
	value: string,
	maxlength: number,
	placeholder?: string,
	optional = false
)}
	<label class="admin-field">
		<span
			>{label}
			{#if optional}<span class="admin-hint">(optional)</span>{/if}</span
		>
		<input type="text" {name} {value} {maxlength} {placeholder} required={!optional} />
	</label>
{/snippet}

<form
	method="POST"
	action={project ? '?/update' : '?/create'}
	enctype="multipart/form-data"
	oninput={form.touch}
	use:enhance={form.submit}
>
	<section class="admin-section">
		<h2>Basics</h2>
		<div class="admin-fields">
			{@render field('title', 'Title', project?.title ?? '', 200)}
			{@render field('year', 'Year', project?.year ?? '', 20, '2026')}
			<label class="admin-field admin-field--wide">
				<span>Subtitle</span>
				<input
					type="text"
					name="subtitle"
					value={project?.subtitle ?? ''}
					maxlength={400}
					required
				/>
			</label>
		</div>
	</section>

	<section class="admin-section">
		<h2>Homepage</h2>
		<label class="admin-field">
			<span>Show as</span>
			<select name="featured" value={String(project?.featured ?? true)} onchange={form.touch}>
				<option value="true">Large project</option>
				<option value="false">B-side, a line in the list below the large projects</option>
			</select>
		</label>
	</section>

	<section class="admin-section">
		<h2>Details</h2>
		<div class="admin-fields">
			{@render field('client', 'Client', project?.client ?? '', 200)}
			{@render field('services', 'Services', project?.services ?? '', 400, 'Design, Development')}
			{@render field(
				'technology',
				'Technology',
				project?.technology ?? '',
				400,
				'SvelteKit, Prisma'
			)}
			{@render field('demoUrl', 'Demo URL', project?.demoUrl ?? '', 500, 'https://example.com')}
			{@render field(
				'githubUrl',
				'GitHub URL',
				project?.githubUrl ?? '',
				500,
				'https://github.com/…',
				true
			)}
		</div>
	</section>

	<section class="admin-section">
		<h2>Banner</h2>
		<div class="admin-field">
			{#if banner}
				<img class="banner banner--{focus}" src={banner} alt="Banner as cropped on a phone" />
				<p class="admin-hint">
					This is how a phone crops it. A wide screen shows the top part over the full width.
				</p>
			{/if}
			<label class="admin-field">
				<span>
					{project ? 'Replace image' : 'Image'}
					<span class="admin-hint">(.jpg, .png or .webp, max 5 MB)</span>
				</span>
				<input
					type="file"
					name="bannerImg"
					accept=".jpg,.jpeg,.png,.webp"
					required={!project}
					onchange={showPreview}
				/>
			</label>
			<label class="admin-field">
				<span>Part to keep in view</span>
				<select name="bannerFocus" bind:value={focus} onchange={form.touch}>
					{#each BANNER_FOCUS as side (side)}
						<option value={side}>{side[0].toUpperCase() + side.slice(1)}</option>
					{/each}
				</select>
			</label>
		</div>
	</section>

	<section class="admin-section">
		<h2>Story</h2>
		<RichText
			name="content"
			label="Story"
			content={project?.content ?? ''}
			tools={['bold', 'italic', 'h2', 'h3', 'bullets', 'numbers']}
			bind:ready
			onchange={form.touch}
		/>
	</section>

	<SaveBar
		{form}
		{error}
		{ready}
		label={project ? 'Save' : 'Create project'}
		cancelHref="/admin/projects"
	/>
</form>

<style>
	.banner {
		display: block;
		width: 100%;
		max-width: 20rem;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		object-position: top;
		box-shadow: 0 0 0 1px var(--admin-line);
	}

	.banner--left {
		object-position: left top;
	}

	.banner--right {
		object-position: right top;
	}
</style>

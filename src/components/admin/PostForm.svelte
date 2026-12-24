<script lang="ts">
	import { enhance } from '$app/forms';
	import { AdminForm } from '$lib/admin-form.svelte';
	import RichText from './RichText.svelte';
	import SaveBar from './SaveBar.svelte';

	interface Props {
		/** Leave out to create a new post. */
		post?: { title: string; publishedAt: Date; content: string };
		error?: string;
	}

	let { post, error }: Props = $props();

	const form = new AdminForm();
	let ready = $state(false);

	const date = $derived((post?.publishedAt ?? new Date()).toISOString().slice(0, 10));
</script>

<form
	method="POST"
	action={post ? '?/update' : '?/create'}
	oninput={form.touch}
	use:enhance={form.submit}
>
	<section class="admin-section">
		<h2>Basics</h2>
		<div class="admin-fields">
			<label class="admin-field">
				<span>Title</span>
				<input type="text" name="title" value={post?.title ?? ''} maxlength={200} required />
			</label>
			<label class="admin-field">
				<span>Publish date <span class="admin-hint">(a future date hides it until then)</span></span
				>
				<input type="date" name="publishedAt" value={date} required />
			</label>
		</div>
	</section>

	<section class="admin-section">
		<h2>Text</h2>
		<RichText
			name="content"
			label="Text"
			content={post?.content ?? ''}
			tools={['bold', 'italic', 'h2', 'h3', 'bullets', 'numbers', 'image']}
			bind:ready
			onchange={form.touch}
		/>
	</section>

	<SaveBar {form} {error} {ready} label={post ? 'Save' : 'Create post'} cancelHref="/admin/blog" />
</form>

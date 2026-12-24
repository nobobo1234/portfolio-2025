<script lang="ts">
	import type { AdminForm } from '$lib/admin-form.svelte';

	interface Props {
		form: AdminForm;
		error?: string;
		label?: string;
		/** False while the text editor is still loading. */
		ready?: boolean;
		cancelHref?: string;
	}

	let { form, error, label = 'Save', ready = true, cancelHref }: Props = $props();

	let problem = $derived(form.failure || error);
	let status = $derived.by(() => {
		if (form.saving) return 'Saving…';
		if (form.dirty) return 'Unsaved changes';
		return form.saved ? 'Saved' : 'No changes';
	});
</script>

<div class="save-bar">
	<p class="save-bar__status" class:is-dirty={form.dirty} role="status">{status}</p>
	{#if problem && !form.saving}
		<p class="save-bar__error" role="alert">{problem}</p>
	{/if}
	{#if cancelHref}
		<a class="admin-link" href={cancelHref}>Cancel</a>
	{/if}
	<button type="submit" class="admin-button" disabled={!ready || !form.dirty || form.saving}>
		{label}
	</button>
</div>

<style>
	.save-bar {
		position: sticky;
		bottom: 0;
		z-index: 10;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
		padding: 1rem 0;
		background: var(--color-bg);
		border-top: 1px solid var(--admin-line);
		/* Covers italic letters below that stick out a little to the left */
		box-shadow: -4px 0 0 var(--color-bg);
	}

	.save-bar__status {
		margin-right: auto;
		font-size: 1rem;
		font-style: italic;
		color: var(--admin-muted);
	}

	.save-bar__status.is-dirty {
		color: var(--color-text);
	}

	.save-bar__error {
		font-size: 1rem;
		color: var(--admin-danger);
	}
</style>

<script lang="ts">
	import { enhance } from '$app/forms';

	interface Props {
		/** What is about to be deleted; the dialog is open while this is set. */
		item: { slug: string; title: string } | null;
		kind: string;
	}

	let { item = $bindable(), kind }: Props = $props();

	let failed = $state(false);

	function open(dialog: HTMLDialogElement) {
		dialog.showModal();
	}
</script>

{#if item}
	<dialog
		class="confirm"
		aria-labelledby="confirm-title"
		use:open
		onclose={() => {
			item = null;
			failed = false;
		}}
	>
		<h2 id="confirm-title">Delete “{item.title}”?</h2>
		<p>This permanently removes the {kind}. It cannot be undone.</p>
		{#if failed}
			<p class="confirm__error" role="alert">Could not delete the {kind}. Try again.</p>
		{/if}
		<form
			method="POST"
			action="?/delete"
			use:enhance={() =>
				async ({ result, update }) => {
					failed = result.type !== 'success';
					if (failed) return;
					await update();
					item = null;
				}}
		>
			<input type="hidden" name="slug" value={item.slug} />
			<button type="button" class="admin-button admin-button--quiet" onclick={() => (item = null)}>
				Cancel
			</button>
			<button type="submit" class="admin-button admin-button--danger">Delete</button>
		</form>
	</dialog>
{/if}

<style>
	.confirm {
		margin: auto;
		width: min(28rem, calc(100% - 3rem));
		padding: 2rem;
		border: none;
		border-radius: 0.6rem;
		background: var(--color-bg);
		color: var(--color-text);
	}

	.confirm::backdrop {
		background: rgba(18, 18, 18, 0.45);
	}

	.confirm h2 {
		font-size: 1.6rem;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.confirm p {
		margin-top: 0.75rem;
		font-size: 1.1rem;
		line-height: 1.5;
	}

	.confirm .confirm__error {
		color: var(--admin-danger);
	}

	.confirm form {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		margin-top: 1.5rem;
	}
</style>

<script lang="ts">
	import ConfirmDelete from '$components/admin/ConfirmDelete.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let toDelete = $state<{ slug: string; title: string } | null>(null);

	const formatDate = (date: Date) =>
		date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
</script>

<svelte:head>
	<title>Writings – Admin</title>
</svelte:head>

<div class="admin-title-row">
	<h1 class="admin-title">Writings</h1>
	<a class="admin-button" href="/admin/blog/new">New post</a>
</div>

{#if data.posts.length > 0}
	<ul class="admin-list">
		{#each data.posts as post (post.id)}
			<li class="admin-row">
				<a class="admin-row__main" href="/admin/blog/{post.slug}">
					<span class="admin-row__title">{post.title}</span>
					<span class="admin-row__meta">
						{formatDate(post.publishedAt)}{post.scheduled ? ' · scheduled' : ''}
					</span>
				</a>
				<button
					type="button"
					class="admin-text-button admin-text-button--danger"
					aria-label="Delete {post.title}"
					onclick={() => (toDelete = { slug: post.slug, title: post.title })}
				>
					Delete
				</button>
			</li>
		{/each}
	</ul>
{:else}
	<p class="admin-empty">No posts yet.</p>
{/if}

<ConfirmDelete bind:item={toDelete} kind="post" />

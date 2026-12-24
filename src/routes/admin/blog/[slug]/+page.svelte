<script lang="ts">
	import PostForm from '$components/admin/PostForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.post.title} – Admin</title>
</svelte:head>

<h1 class="admin-title">{data.post.title}</h1>
<PostForm post={data.post} error={form?.error} />

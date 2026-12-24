<script lang="ts">
	import PostForm from '$components/admin/PostForm.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>New post – Admin</title>
</svelte:head>

<h1 class="admin-title">New post</h1>
<PostForm error={form?.error} />

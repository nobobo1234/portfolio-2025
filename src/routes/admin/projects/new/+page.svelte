<script lang="ts">
	import ProjectForm from '$components/admin/ProjectForm.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>New project – Admin</title>
</svelte:head>

<h1 class="admin-title">New project</h1>
<ProjectForm error={form?.error} />

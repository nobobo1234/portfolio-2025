<script lang="ts">
	import ProjectForm from '$components/admin/ProjectForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.project.title} – Admin</title>
</svelte:head>

<h1 class="admin-title">{data.project.title}</h1>
<ProjectForm project={data.project} error={form?.error} />

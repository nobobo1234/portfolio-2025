<script lang="ts">
	import { tick } from 'svelte';
	import { deserialize, enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import ConfirmDelete from '$components/admin/ConfirmDelete.svelte';
	import { dropIndex, moveItem } from '$lib/reorder';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Reordered right away; follows the server again as soon as new data arrives.
	let projects = $derived(data.projects);
	let toDelete = $state<{ slug: string; title: string } | null>(null);
	let status = $state('');

	let drag = $state<{
		from: number;
		to: number;
		startY: number;
		distance: number;
		height: number;
	}>();

	function startDrag(e: PointerEvent & { currentTarget: HTMLElement }, index: number) {
		if (e.button !== 0) return;
		// Stops the browser from selecting text and dragging the thumbnail.
		e.preventDefault();
		e.currentTarget.focus();
		drag = {
			from: index,
			to: index,
			startY: e.clientY + window.scrollY,
			distance: 0,
			height: e.currentTarget.closest('li')!.offsetHeight
		};
	}

	function moveDrag(e: PointerEvent) {
		if (!drag) return;
		drag.distance = e.clientY + window.scrollY - drag.startY;
		drag.to = dropIndex(drag.from, drag.distance, drag.height, projects.length);
	}

	function endDrag() {
		if (!drag) return;
		const { from, to } = drag;
		drag = undefined;
		if (from !== to) move(from, to);
	}

	/** How far a row has to shift to make room for the dragged one. */
	function shift(index: number): number {
		if (!drag) return 0;
		if (index === drag.from) return drag.distance;
		if (index > drag.from && index <= drag.to) return -drag.height;
		if (index < drag.from && index >= drag.to) return drag.height;
		return 0;
	}

	async function moveWithKeys(e: KeyboardEvent, index: number) {
		const to = index + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0);
		if (to === index) return;
		e.preventDefault();
		if (to < 0 || to >= projects.length) return;

		const { id } = projects[index];
		move(index, to);
		// Moving the row in the page makes it lose focus.
		await tick();
		document.getElementById(`handle-${id}`)?.focus();
	}

	async function move(from: number, to: number) {
		projects = moveItem(projects, from, to);
		status = 'Saving order…';

		const body = new FormData();
		body.set('order', JSON.stringify(projects.map(({ id }) => id)));

		try {
			const response = await fetch('?/reorder', {
				method: 'POST',
				headers: { 'x-sveltekit-action': 'true' },
				body
			});
			const result = deserialize(await response.text());
			if (result.type !== 'success') throw new Error();
			status = 'Order saved';
		} catch {
			status = 'Could not save the order. The previous order is back.';
			await invalidateAll();
		}
	}
</script>

<svelte:head>
	<title>Projects – Admin</title>
</svelte:head>

<svelte:window
	onpointermove={moveDrag}
	onpointerup={endDrag}
	onpointercancel={() => (drag = undefined)}
/>

<div class="admin-title-row">
	<h1 class="admin-title">Projects</h1>
	<a class="admin-button" href="/admin/projects/new">New project</a>
</div>

{#if projects.length > 0}
	<p class="intro admin-hint">
		Drag to change the order on the homepage. B-sides are always listed below the large projects.
		<span role="status">{status}</span>
	</p>
	<ul class="admin-list" class:is-dragging={drag}>
		{#each projects as project, index (project.id)}
			<li
				class="admin-row"
				class:is-dragged={drag?.from === index}
				class:is-hidden={!project.visible}
				style:transform={drag ? `translateY(${shift(index)}px)` : undefined}
			>
				<button
					type="button"
					class="handle"
					id="handle-{project.id}"
					aria-label="Move {project.title}, use the arrow keys"
					onpointerdown={(e) => startDrag(e, index)}
					onkeydown={(e) => moveWithKeys(e, index)}
				>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M2 5.5h12M2 10.5h12" stroke="currentColor" stroke-width="1.2" />
					</svg>
				</button>
				<img class="thumbnail" src={project.bannerImgUrl} alt="" />
				<a class="admin-row__main" href="/admin/projects/{project.slug}">
					<span class="admin-row__title">{project.title}</span>
					<span class="admin-row__meta">
						{[project.year, !project.featured && 'b-side', !project.visible && 'hidden']
							.filter(Boolean)
							.join(' · ')}
					</span>
				</a>
				<form method="POST" action="?/toggleVisibility" use:enhance>
					<input type="hidden" name="slug" value={project.slug} />
					<button
						type="submit"
						class="admin-text-button"
						aria-label="{project.visible ? 'Hide' : 'Show'} {project.title}"
					>
						{project.visible ? 'Hide' : 'Show'}
					</button>
				</form>
				<button
					type="button"
					class="admin-text-button admin-text-button--danger"
					aria-label="Delete {project.title}"
					onclick={() => (toDelete = { slug: project.slug, title: project.title })}
				>
					Delete
				</button>
			</li>
		{/each}
	</ul>
{:else}
	<p class="admin-empty">No projects yet.</p>
{/if}

<ConfirmDelete bind:item={toDelete} kind="project" />

<style>
	.intro {
		margin-bottom: 1rem;
	}

	.is-dragging {
		user-select: none;
		cursor: grabbing;
	}

	.is-dragging .admin-row:not(.is-dragged) {
		transition: transform 0.2s ease;
	}

	.is-dragged {
		position: relative;
		z-index: 1;
		box-shadow: 0 8px 24px rgba(18, 18, 18, 0.12);
	}

	.is-hidden .thumbnail,
	.is-hidden .admin-row__title {
		opacity: 0.45;
	}

	.handle {
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0.8rem;
		border: none;
		background: none;
		color: var(--admin-muted);
		cursor: grab;
		/* Dragging on a touch screen must not scroll the page */
		touch-action: none;
	}

	.is-dragging .handle {
		cursor: inherit;
	}

	.handle svg {
		display: block;
	}

	.thumbnail {
		flex: none;
		width: 6rem;
		height: 3.5rem;
		object-fit: cover;
		object-position: top;
		box-shadow: 0 0 0 1px var(--admin-line);
	}

	@media (max-width: 768px) {
		.admin-row {
			gap: 0.4rem;
		}

		.thumbnail {
			display: none;
		}
	}
</style>

<script lang="ts">
	import { defaultExtensions, Tipex, type TipexEditor } from '@friendofsvelte/tipex';
	import type { EditorEvents } from '@tiptap/core';
	import { Image } from '@tiptap/extension-image';
	import ImageUploadModal from '$components/ImageUploadModal.svelte';

	type Tool = 'bold' | 'italic' | 'h2' | 'h3' | 'bullets' | 'numbers' | 'image';

	interface Props {
		/** Name of the form field that receives the document as JSON. */
		name: string;
		label: string;
		/** The stored document as JSON, or an empty string for a new one. */
		content: string;
		tools: Tool[];
		ready?: boolean;
		onchange: () => void;
	}

	let { name, label, content, tools, ready = $bindable(false), onchange }: Props = $props();

	let editor: TipexEditor = $state();
	let json = $state('');
	let showImageModal = $state(false);

	// Keep every default extension: the editor silently drops content it has no extension for.
	const extensions = [
		...defaultExtensions.filter((extension) => extension.name !== 'image'),
		Image.configure({ inline: true, allowBase64: false })
	];

	const toolbar: Record<
		Tool,
		{ text: string; title: string; active: () => boolean | undefined; run: () => void }
	> = {
		bold: {
			text: 'B',
			title: 'Bold (⌘B)',
			active: () => editor?.isActive('bold'),
			run: () => editor?.chain().focus().toggleMark('bold').run()
		},
		italic: {
			text: 'I',
			title: 'Italic (⌘I)',
			active: () => editor?.isActive('italic'),
			run: () => editor?.chain().focus().toggleMark('italic').run()
		},
		h2: {
			text: 'Heading',
			title: 'Heading',
			active: () => editor?.isActive('heading', { level: 2 }),
			run: () => editor?.chain().focus().toggleNode('heading', 'paragraph', { level: 2 }).run()
		},
		h3: {
			text: 'Subheading',
			title: 'Subheading',
			active: () => editor?.isActive('heading', { level: 3 }),
			run: () => editor?.chain().focus().toggleNode('heading', 'paragraph', { level: 3 }).run()
		},
		bullets: {
			text: '• List',
			title: 'Bullet list',
			active: () => editor?.isActive('bulletList'),
			run: () => editor?.chain().focus().toggleList('bulletList', 'listItem').run()
		},
		numbers: {
			text: '1. List',
			title: 'Numbered list',
			active: () => editor?.isActive('orderedList'),
			run: () => editor?.chain().focus().toggleList('orderedList', 'listItem').run()
		},
		image: {
			text: 'Image',
			title: 'Insert image',
			active: () => false,
			run: () => (showImageModal = true)
		}
	};

	function handleCreate({ editor: created }: EditorEvents['create']) {
		if (content) created.commands.setContent(JSON.parse(content), false);
		json = JSON.stringify(created.getJSON());
		ready = true;
	}

	function handleUpdate({ editor: updated }: EditorEvents['update']) {
		json = JSON.stringify(updated.getJSON());
		onchange();
	}

	/** Moves the modal out of the surrounding form, because it contains a form of its own. */
	function outsideForm(node: HTMLElement) {
		document.body.append(node);
		return { destroy: () => node.remove() };
	}

	function insertImage(src: string) {
		showImageModal = false;
		editor?.chain().focus().insertContent({ type: 'image', attrs: { src } }).run();
	}
</script>

<div class="rich-text" role="group" aria-label={label}>
	<Tipex
		bind:tipex={editor}
		{extensions}
		autofocus={false}
		oncreate={handleCreate}
		onupdate={handleUpdate}
		controlComponent={null}
	>
		{#snippet head()}
			<div class="rich-text__toolbar">
				{#each tools as tool (tool)}
					{@const { text, title, active, run } = toolbar[tool]}
					<button
						type="button"
						class="rich-text__tool rich-text__tool--{tool}"
						class:is-active={active()}
						aria-pressed={active()}
						{title}
						onclick={run}
					>
						{text}
					</button>
				{/each}
			</div>
		{/snippet}
	</Tipex>
	<input type="hidden" {name} value={json} />
</div>

{#if showImageModal}
	<div use:outsideForm>
		<ImageUploadModal onInsert={insertImage} onClose={() => (showImageModal = false)} />
	</div>
{/if}

<style>
	.rich-text__toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		padding: 0.4rem;
		border-bottom: 1px solid var(--admin-line);
	}

	.rich-text__tool {
		min-width: 2.25rem;
		min-height: 2.25rem;
		padding: 0 0.6rem;
		border: none;
		border-radius: 0.3rem;
		background: transparent;
		color: var(--admin-muted);
		font-family: var(--font-serif);
		font-size: 1rem;
		cursor: pointer;
	}

	.rich-text__tool:hover,
	.rich-text__tool.is-active {
		background: rgba(18, 18, 18, 0.07);
		color: var(--color-text);
	}

	.rich-text__tool--bold {
		font-weight: 700;
	}

	.rich-text__tool--italic {
		font-style: italic;
	}

	.rich-text :global(.tipex-editor) {
		border: 1px solid var(--admin-field-line);
		border-radius: 0.4rem;
		background: white;
	}

	.rich-text :global(.tipex-editor.focused) {
		border-color: var(--color-text);
		box-shadow: none;
	}

	/* The editor adds these basics itself in a style tag, but our CSP blocks that. */
	.rich-text :global(.ProseMirror) {
		position: relative;
		overflow-wrap: break-word;
		white-space: break-spaces;
		font-variant-ligatures: none;
	}

	.rich-text :global(.ProseMirror pre) {
		white-space: pre-wrap;
	}

	.rich-text :global(.ProseMirror [contenteditable='false']) {
		white-space: normal;
	}

	.rich-text :global(img.ProseMirror-separator) {
		display: inline;
		width: 0;
		height: 0;
		margin: 0;
	}

	.rich-text :global(.ProseMirror-gapcursor) {
		display: none;
	}

	.rich-text :global(.ProseMirror) {
		padding: 0.5rem;
		font-family: var(--font-serif);
		font-size: 1.1rem;
		line-height: 1.6;
	}

	.rich-text :global(.ProseMirror img) {
		max-width: 100%;
	}

	.rich-text :global(.ProseMirror ul),
	.rich-text :global(.ProseMirror ol) {
		padding-left: 1.5rem;
		margin-bottom: 0.75rem;
	}

	.rich-text :global(.ProseMirror ul) {
		list-style: disc;
	}

	.rich-text :global(.ProseMirror ol) {
		list-style: decimal;
	}
</style>

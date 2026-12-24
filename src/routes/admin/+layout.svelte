<script lang="ts">
	import tipexStylesHref from '@friendofsvelte/tipex/styles/index.css?url';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	import './admin.css';

	let { children }: LayoutProps = $props();

	const tabs = [
		{ href: '/admin', label: 'Home' },
		{ href: '/admin/projects', label: 'Projects' },
		{ href: '/admin/blog', label: 'Writings' }
	];

	const isCurrent = (href: string) =>
		href === '/admin' ? page.url.pathname === href : page.url.pathname.startsWith(href);
</script>

<svelte:head>
	<link rel="stylesheet" href={tipexStylesHref} />
</svelte:head>

<div class="admin">
	<header class="admin-header">
		<a class="admin-header__logo" href="/admin">noah. <i>admin</i></a>
		<nav aria-label="Admin">
			{#each tabs as { href, label } (href)}
				<a {href} aria-current={isCurrent(href) ? 'page' : undefined}>{label}</a>
			{/each}
		</nav>
		<div class="admin-header__actions">
			<a class="admin-link" href="/">View site</a>
			<form method="POST" action="/logout">
				<button class="admin-text-button" type="submit">Log out</button>
			</form>
		</div>
	</header>

	{@render children()}
</div>

<style>
	.admin-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 2.5rem;
		padding: 1rem 0;
		border-bottom: 1px solid var(--admin-line);
	}

	.admin-header__logo {
		font-size: 2rem;
		font-weight: bold;
		color: inherit;
		text-decoration: none;
	}

	.admin-header__logo i {
		font-weight: 400;
		color: var(--admin-muted);
	}

	nav {
		display: flex;
		gap: 1.5rem;
	}

	nav a {
		padding: 0.6rem 0;
		font-size: 1.2rem;
		color: var(--admin-muted);
		text-decoration: none;
		border-bottom: 1px solid transparent;
	}

	nav a:hover {
		color: var(--color-text);
	}

	nav a[aria-current] {
		color: var(--color-text);
		border-bottom-color: currentColor;
	}

	.admin-header__actions {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin-left: auto;
	}

	@media (max-width: 768px) {
		/* Logo and actions share the first line, the tabs get their own */
		nav {
			order: 3;
			width: 100%;
		}

		.admin-header__logo {
			font-size: 1.6rem;
		}
	}
</style>

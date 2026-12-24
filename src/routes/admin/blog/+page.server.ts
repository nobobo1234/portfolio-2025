import { fail, type Actions } from '@sveltejs/kit';
import { prisma } from '$lib/server/prisma';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const now = new Date();
	const posts = await prisma.blog.findMany({
		orderBy: { publishedAt: 'desc' },
		select: { id: true, slug: true, title: true, publishedAt: true }
	});

	return { posts: posts.map((post) => ({ ...post, scheduled: post.publishedAt > now })) };
};

export const actions: Actions = {
	delete: async ({ request }) => {
		const slug = String((await request.formData()).get('slug') ?? '');
		const { count } = await prisma.blog.deleteMany({ where: { slug } });
		if (count === 0) return fail(404, { error: 'Post not found.' });
	}
};

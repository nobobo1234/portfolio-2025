import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '$lib/server/prisma';
import { blogContentDocJsonToHtml } from '$lib/content/blog-content-render';
import { nextPiece } from '$lib/reading-companion';
import { countWords, readingMinutes } from '$lib/reading-time';

function extractDescription(html: string, maxLength = 155): string {
	return html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, maxLength);
}

export const load: PageServerLoad = async ({ params }) => {
	const [post, published] = await Promise.all([
		prisma.blog.findUnique({ where: { slug: params.slug } }),
		// The same posts in the same order as on the homepage
		prisma.blog.findMany({
			where: { publishedAt: { lte: new Date() } },
			orderBy: { publishedAt: 'desc' },
			select: { slug: true, title: true }
		})
	]);

	if (!post) {
		error(404, 'Blog post not found');
	}

	const contentHtml = blogContentDocJsonToHtml(post.content);

	return {
		post: {
			title: post.title,
			publishedAt: post.publishedAt,
			publishedAtIso: post.publishedAt.toISOString(),
			description: extractDescription(contentHtml),
			contentHtml,
			minutes: readingMinutes(countWords(post.content))
		},
		next: nextPiece(published, post.slug)
	};
};

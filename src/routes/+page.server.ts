import type { PageServerLoad } from './$types';
import { docToRenderTokens } from '$lib/content/home-content-render';
import { countWords, readingMinutes, stringLengths } from '$lib/reading-time';
import { loadNormalizedHomeContent } from '$lib/server/home-content';
import { prisma } from '$lib/server/prisma';

export const load: PageServerLoad = async () => {
	const [{ startQuoteDoc, heroSubtitle, aboutSection, photoUrl, contactEmail }, projects, blogs] =
		await Promise.all([
			loadNormalizedHomeContent(),
			prisma.project.findMany({
				where: { visible: true },
				orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
				select: {
					slug: true,
					title: true,
					subtitle: true,
					year: true,
					bannerImgUrl: true,
					bannerFocus: true,
					featured: true,
					technology: true
				}
			}),
			prisma.blog.findMany({
				where: { publishedAt: { lte: new Date() } },
				orderBy: { publishedAt: 'desc' },
				select: { slug: true, title: true, publishedAt: true, content: true }
			})
		]);

	const words = blogs.map(({ content }) => countWords(content));
	const lengths = stringLengths(words);

	return {
		startQuoteTokens: docToRenderTokens(startQuoteDoc),
		heroSubtitle,
		aboutSection,
		photoUrl,
		contactEmail,
		projects: projects.filter(({ featured }) => featured),
		bSides: projects.filter(({ featured }) => !featured),
		blogs: blogs.map(({ slug, title, publishedAt }, i) => ({
			slug,
			title,
			publishedAt,
			minutes: readingMinutes(words[i]),
			length: lengths[i]
		}))
	};
};

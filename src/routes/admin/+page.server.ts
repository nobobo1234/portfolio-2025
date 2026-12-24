import { fail, type Actions } from '@sveltejs/kit';
import { z } from 'zod';
import { prisma } from '$lib/server/prisma';
import {
	ABOUT_SECTION_MAX_LENGTH,
	CONTACT_EMAIL_MAX_LENGTH,
	HERO_SUBTITLE_MAX_LENGTH,
	HOME_CONTENT_ID,
	StartQuoteDocSchema
} from '$lib/content/home-content-schema';
import {
	sanitizeAboutSection,
	sanitizeContactEmail,
	sanitizeHeroSubtitle,
	startQuoteDocToJson
} from '$lib/content/home-content-normalize';
import { loadNormalizedHomeContent } from '$lib/server/home-content';
import type { PageServerLoad } from './$types';

const HomeSchema = z.object({
	startQuoteDoc: z.string().max(20000),
	heroSubtitle: z.string().trim().min(1, 'Fill in a subtitle.'),
	aboutSection: z.string().trim().min(1, 'Fill in the about text.'),
	contactEmail: z.string().trim().pipe(z.email('Fill in a valid email address.')),
	// Empty means the default photo.
	photoUrl: z.union([z.literal(''), z.string().startsWith('/uploads/')])
});

export const load: PageServerLoad = async () => {
	const { startQuoteDocJson, heroSubtitle, aboutSection, photoUrl, contactEmail } =
		await loadNormalizedHomeContent();

	return {
		startQuoteDocJson,
		heroSubtitle,
		aboutSection,
		photoUrl,
		contactEmail,
		heroSubtitleMaxLength: HERO_SUBTITLE_MAX_LENGTH,
		aboutSectionMaxLength: ABOUT_SECTION_MAX_LENGTH,
		contactEmailMaxLength: CONTACT_EMAIL_MAX_LENGTH
	};
};

export const actions: Actions = {
	save: async ({ request }) => {
		const parsed = HomeSchema.safeParse(Object.fromEntries(await request.formData()));
		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0].message });
		}

		let rawQuote: unknown;
		try {
			rawQuote = JSON.parse(parsed.data.startQuoteDoc);
		} catch {
			rawQuote = null;
		}
		const quote = StartQuoteDocSchema.safeParse(rawQuote);
		if (!quote.success) {
			return fail(400, {
				error: 'The opening line can only contain plain and italic text, without empty lines.'
			});
		}

		const content = {
			startQuoteDoc: startQuoteDocToJson(quote.data),
			heroSubtitle: sanitizeHeroSubtitle(parsed.data.heroSubtitle),
			aboutSection: sanitizeAboutSection(parsed.data.aboutSection),
			contactEmail: sanitizeContactEmail(parsed.data.contactEmail),
			photoUrl: parsed.data.photoUrl || null
		};

		await prisma.homeContent.upsert({
			where: { id: HOME_CONTENT_ID },
			update: content,
			create: { id: HOME_CONTENT_ID, ...content }
		});
	}
};

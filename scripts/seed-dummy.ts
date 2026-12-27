/**
 * Seeds placeholder projects and writings so the site can be designed against
 * realistic content. Safe to re-run: rows are upserted on their slug.
 *
 *   node --import tsx scripts/seed-dummy.ts
 */
import 'dotenv/config';
import { PrismaClient } from '../prisma/generated/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import type { ProjectContentDoc } from '../src/lib/content/project-content-schema';
import type { BlogContentDoc } from '../src/lib/content/blog-content-schema';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is not set');

const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: databaseUrl }) });

// --- Tiny doc builders so the fixtures below stay readable ------------------

const t = (text: string, ...marks: Array<'bold' | 'italic' | 'code'>) =>
	marks.length ? { type: 'text' as const, text, marks: marks.map((type) => ({ type })) } : { type: 'text' as const, text };
const link = (text: string, href: string) => ({
	type: 'text' as const,
	text,
	marks: [{ type: 'link' as const, attrs: { href } }]
});
const p = (...content: any[]) => ({ type: 'paragraph' as const, content });
const h = (level: number, text: string) => ({
	type: 'heading' as const,
	attrs: { level },
	content: [t(text)]
});
const quote = (text: string) => ({ type: 'blockquote' as const, content: [p(t(text))] });
const ul = (...items: string[]) => ({
	type: 'bulletList' as const,
	content: items.map((item) => ({ type: 'listItem' as const, content: [p(t(item))] }))
});
const ol = (...items: string[]) => ({
	type: 'orderedList' as const,
	content: items.map((item) => ({ type: 'listItem' as const, content: [p(t(item))] }))
});
const code = (language: string, text: string) => ({
	type: 'codeBlock' as const,
	attrs: { language },
	content: [t(text)]
});
const hr = { type: 'horizontalRule' as const };
const doc = (...content: any[]) => ({ type: 'doc' as const, content });

// --- Projects ---------------------------------------------------------------

const projects: Array<{
	slug: string;
	title: string;
	subtitle: string;
	client: string;
	year: string;
	services: string;
	demoUrl: string;
	githubUrl: string | null;
	bannerImgUrl: string;
	technology: string;
	visible: boolean;
	content: ProjectContentDoc;
}> = [
	{
		slug: 'ledger-lantern',
		title: 'Ledger & Lantern',
		subtitle: 'A bookshop that reads like the shop itself: slow, warm, a little bit crooked.',
		client: 'Ledger & Lantern Books',
		year: '2026',
		services: 'Design, Development, Copy support',
		demoUrl: 'https://ledgerandlantern.example.com',
		githubUrl: 'https://github.com/noahvanboven/ledger-lantern',
		bannerImgUrl: '/led.jpeg',
		technology: 'SvelteKit, Prisma, GSAP',
		visible: true,
		content: doc(
			p(
				t(
					'Ledger & Lantern is a second-hand bookshop on a street where nothing lines up. The floor slopes, the shelves lean, and the owner refuses to sort anything alphabetically. The old site was a stock template that made the place look like every other shop in the country.'
				)
			),
			h(2, 'The idea'),
			p(
				t('The brief was one sentence: '),
				t('"make it feel like walking in."', 'italic'),
				t(
					' So the layout was built on a very slight rotation, images sit at angles the grid does not agree with, and the type is set in a serif that has a bit of ink in it.'
				)
			),
			quote('People kept saying the old site felt like a supermarket. Nobody says that now.'),
			h(2, 'What it does'),
			ul(
				'A catalogue of about 4,000 titles, searchable by mood as well as by author.',
				'Staff notes handwritten into the record and shown alongside the blurb.',
				'A reservation flow that holds a book for 48 hours with no account required.'
			),
			h(2, 'The hard part'),
			p(
				t(
					'The stock system was a 12-year-old Access database exported nightly to CSV. Rather than fight it, the import runs as a scheduled job that normalises the mess and flags anything it cannot parse for a human to look at.'
				)
			),
			code(
				'ts',
				"const normalised = rows\n  .map(parseRow)\n  .filter((row): row is StockRow => row !== null);"
			),
			hr,
			p(
				t('Live at '),
				link('ledgerandlantern.example.com', 'https://ledgerandlantern.example.com'),
				t('.')
			)
		)
	},
	{
		slug: 'ssra-atlas',
		title: 'SSRA Atlas',
		subtitle: 'Twenty years of field research, finally on one map.',
		client: 'Society for Small River Archaeology',
		year: '2025',
		services: 'Design, Development, Data modelling',
		demoUrl: 'https://atlas.ssra.example.org',
		githubUrl: 'https://github.com/noahvanboven/ssra-atlas',
		bannerImgUrl: '/ssra2.png',
		technology: 'SvelteKit, PostGIS, MapLibre',
		visible: true,
		content: doc(
			p(
				t(
					'The SSRA had two decades of dig records living in spreadsheets, shoeboxes and one very brave volunteer’s memory. The Atlas pulls all of it onto a single map that a researcher can actually read.'
				)
			),
			h(2, 'Structure first'),
			p(
				t(
					'Before a pixel was drawn, every record type was mapped to a shared schema. A find is a find whether it was logged in 2004 on paper or last week on a phone.'
				)
			),
			ol(
				'Digitise and de-duplicate 20 years of records.',
				'Model sites, trenches, contexts and finds as a proper hierarchy.',
				'Give each layer its own map style so density reads at a glance.'
			),
			h(2, 'Design notes'),
			p(
				t(
					'Maps invite clutter. This one holds back: one accent colour, no drop shadows, and labels that fade rather than collide. Everything that is not the data is quiet on purpose.'
				)
			),
			quote(
				'The first version had six colours. The version people liked had one, plus opacity.'
			),
			h(2, 'Performance'),
			p(
				t('Around 38,000 points render at 60fps by clustering server-side and shipping '),
				t('vector tiles', 'code'),
				t(' rather than GeoJSON blobs.')
			)
		)
	},
	{
		slug: 'danique-studio',
		title: 'Danique Studio',
		subtitle: 'A ceramicist’s portfolio where the work is allowed to sit still.',
		client: 'Danique Meijer',
		year: '2025',
		services: 'Art direction, Development',
		demoUrl: 'https://daniquestudio.example.com',
		githubUrl: null,
		bannerImgUrl: '/danique.png',
		technology: 'SvelteKit, Sharp, Lenis',
		visible: true,
		content: doc(
			p(
				t(
					'Danique makes slow, heavy, imperfect pots. The site had to do the same thing: hold one object at a time and let it be looked at.'
				)
			),
			h(2, 'One rule'),
			p(t('No carousel. '), t('Ever.', 'bold'), t(' Scrolling is the only navigation.')),
			p(
				t(
					'Each piece gets a full viewport, a single photograph, and three lines of text: what it is, what it is made of, and whether it is still available. Nothing else earns the space.'
				)
			),
			h(2, 'Photography pipeline'),
			ul(
				'Originals are uploaded at full resolution and never touched.',
				'Sharp generates four widths plus an AVIF variant on write, not on request.',
				'A tiny blurred placeholder is inlined so nothing pops in.'
			),
			quote('The whole site is 340KB on first load. Most of that is one photograph.'),
			h(2, 'Outcome'),
			p(
				t(
					'Enquiries roughly doubled in the first two months, which Danique attributes entirely to the photographs and which I am not going to argue with.'
				)
			)
		)
	},
	{
		slug: 'nocturne-fm',
		title: 'Nocturne FM',
		subtitle: 'A late-night radio station that only exists between midnight and six.',
		client: 'Self-initiated',
		year: '2024',
		services: 'Concept, Design, Development',
		demoUrl: 'https://nocturne.example.fm',
		githubUrl: 'https://github.com/noahvanboven/nocturne-fm',
		bannerImgUrl: '/ssra2.jpeg',
		technology: 'SvelteKit, Web Audio API, Node',
		visible: true,
		content: doc(
			p(
				t(
					'Nocturne FM is a side project with one gimmick: visit it during the day and there is nothing there. A single line of text tells you to come back later.'
				)
			),
			h(2, 'Why bother'),
			p(
				t(
					'Because scarcity is a design material. A site that is closed most of the time gets talked about in a way that a site which is always open does not.'
				)
			),
			quote('It is closed sixteen hours a day and that is the most-quoted thing about it.'),
			h(2, 'Under the hood'),
			ul(
				'A Node process streams a rotating playlist; there is no live DJ.',
				'The waveform is drawn from an AnalyserNode, throttled to 30fps to spare laptop fans.',
				'Server time decides whether the site is open — never the client clock.'
			),
			code(
				'ts',
				"const hour = new Date().getUTCHours();\nconst isOpen = hour >= 23 || hour < 5;"
			),
			hr,
			p(t('Open the tab after midnight. That is the whole review.'))
		)
	},
	{
		slug: 'quiet-hours',
		title: 'Quiet Hours',
		subtitle: 'An unfinished experiment in reading interfaces. Parked, not abandoned.',
		client: 'Self-initiated',
		year: '2026',
		services: 'Concept, Prototype',
		demoUrl: 'https://quiethours.example.com',
		githubUrl: null,
		bannerImgUrl: '/led.png',
		technology: 'Svelte, Hyphenopoly',
		visible: false,
		content: doc(
			p(
				t(
					'A prototype for long-form reading where line length, hyphenation and leading respond to how fast you are actually reading. Hidden while it is still more idea than product.'
				)
			),
			h(2, 'Status'),
			p(t('Parked at the point where it works but is not yet worth defending.'))
		)
	}
];

// --- Writings ---------------------------------------------------------------

const posts: Array<{
	slug: string;
	title: string;
	publishedAt: Date;
	content: BlogContentDoc;
}> = [
	{
		slug: 'websites-that-sound-like-someone',
		title: 'Websites that sound like someone',
		publishedAt: new Date('2026-07-14T09:00:00Z'),
		content: doc(
			p(
				t(
					'Most websites are written in the same voice. Not a bad voice — just nobody’s. It is the voice of a company that has been through three rounds of feedback and come out smooth.'
				)
			),
			h(2, 'The smoothing problem'),
			p(
				t(
					'Every round of review removes the thing someone might object to. Do that enough times and what is left is technically correct and completely forgettable. The odd sentence was the whole point.'
				)
			),
			quote(
				'If you read the copy out loud and nobody could tell it was you, it is not finished. It is sanded.'
			),
			h(2, 'What to keep'),
			ul(
				'The sentence that is slightly too long because that is how you talk.',
				'The joke that only half the audience will get.',
				'The specific number instead of the round one.'
			),
			h(2, 'A test'),
			p(
				t('Send the homepage copy to a friend with the name removed and ask them to guess. If they cannot, the site belongs to nobody.')
			),
			hr,
			p(t('Related reading: '), link('the original Ledger & Lantern brief', 'https://example.com/brief'), t('.'))
		)
	},
	{
		slug: 'against-the-carousel',
		title: 'Against the carousel',
		publishedAt: new Date('2026-05-02T09:00:00Z'),
		content: doc(
			p(
				t(
					'Someone asks for a carousel roughly once a month. It is always the same conversation, so here it is written down once.'
				)
			),
			h(2, 'What actually happens'),
			ol(
				'Slide one gets seen.',
				'Slide two gets seen by the people who waited.',
				'Slides three through six do not exist.'
			),
			p(
				t('A carousel is a way of agreeing not to decide. '),
				t('Deciding is the job.', 'bold')
			),
			h(2, 'What to do instead'),
			ul(
				'Pick the strongest thing and give it the space.',
				'Stack the rest vertically and let scrolling do the work.',
				'If it genuinely will not fit, the page is trying to be two pages.'
			),
			quote('Nobody has ever left a site saying they wished they had seen slide four.'),
			h(2, 'The exception'),
			p(
				t(
					'Product galleries, where the user has already decided they want to look at one object from several angles. That is not a carousel. That is a viewer.'
				)
			)
		)
	},
	{
		slug: 'ten-thousand-hours-of-css',
		title: 'Ten thousand hours of CSS and I still centre things wrong',
		publishedAt: new Date('2026-02-19T09:00:00Z'),
		content: doc(
			p(
				t(
					'I have been writing CSS since I was eleven. Two weeks ago I spent forty minutes on a div that would not sit in the middle of its parent. Here is what I have made peace with.'
				)
			),
			h(2, 'Things that are still hard'),
			ul(
				'Anything involving a percentage height.',
				'Making a sticky element behave inside a transformed ancestor.',
				'Remembering that flex items refuse to shrink below their content.'
			),
			p(t('That last one has a fix and I look it up every single time:')),
			code('css', '.item {\n  min-width: 0;\n}'),
			h(2, 'Things that got genuinely better'),
			ul(
				'Grid replaced roughly everything I used to do with floats and regret.',
				'Custom properties made theming a five-line change.',
				'clamp() ended most of the media-query archaeology.'
			),
			quote('Expertise is not knowing the answer. It is knowing which of five wrong guesses to try first.'),
			h(2, 'The point'),
			p(
				t(
					'Getting better does not feel like getting better. It feels like the same confusion arriving faster and leaving sooner.'
				)
			)
		)
	},
	{
		slug: 'the-tape-on-the-photograph',
		title: 'The tape on the photograph',
		publishedAt: new Date('2025-11-08T09:00:00Z'),
		content: doc(
			p(
				t(
					'There is a strip of fake tape holding the photograph on my homepage. It is a div. It has no function. I have been asked to remove it twice and refused twice.'
				)
			),
			h(2, 'Ornament is not waste'),
			p(
				t(
					'The argument against it is that it does nothing. That is true in the same way a serif does nothing. It signals that a person made a decision here, and that is a function.'
				)
			),
			quote('A page with nothing extra on it does not read as clean. It reads as unfinished.'),
			h(2, 'Where the line is'),
			p(t('Ornament stops paying for itself when it:')),
			ul(
				'Costs a network request.',
				'Moves when it should not.',
				'Gets in the way of reading.'
			),
			p(
				t('The tape is '),
				t('one element, no image, no script', 'code'),
				t('. It sits well inside the budget.')
			)
		)
	},
	{
		slug: 'notes-on-scroll-restoration',
		title: 'Notes on scroll restoration, written while losing to it',
		publishedAt: new Date('2026-09-30T09:00:00Z'),
		content: doc(
			p(
				t(
					'A future-dated draft, kept unpublished on purpose so the homepage query has something to filter out.'
				)
			),
			p(
				t(
					'Smooth scrolling, the View Transition API and browser scroll restoration all want to own the scroll position, and they do not negotiate.'
				)
			)
		)
	}
];

async function main() {
	for (const project of projects) {
		const { slug, ...rest } = project;
		const data = { ...rest, content: JSON.stringify(project.content) };
		await prisma.project.upsert({
			where: { slug },
			update: data,
			create: { slug, ...data }
		});
	}

	for (const post of posts) {
		const { slug, ...rest } = post;
		const data = { ...rest, content: JSON.stringify(post.content) };
		await prisma.blog.upsert({
			where: { slug },
			update: data,
			create: { slug, ...data }
		});
	}

	console.log(`Seeded ${projects.length} projects and ${posts.length} writings.`);
}

main()
	.catch((error) => {
		console.error('Dummy seed failed:', error);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});

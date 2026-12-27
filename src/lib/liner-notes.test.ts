import assert from 'node:assert/strict';
import { test } from 'node:test';
import { externalUrl, linerNotes } from './liner-notes';

const EMPTY = { client: '', year: '', services: '', technology: '' };

/** The sentences as a visitor reads them. */
function read(credits: Partial<typeof EMPTY>): string[] {
	return linerNotes({ ...EMPTY, ...credits }).map((parts) => parts.map((p) => p.text).join(''));
}

test('writes the project data as sentences', () => {
	assert.deepEqual(
		read({
			client: 'SSRA',
			year: '2025',
			services: 'Design, Development, Copy support',
			technology: 'SvelteKit, Prisma, Sharp'
		}),
		[
			'Made for SSRA in 2025.',
			'Noah on design, development and copy support.',
			'Played on SvelteKit, Prisma and Sharp.'
		]
	);
});

test('marks the facts, not the words around them', () => {
	const [sentence] = linerNotes({ ...EMPTY, technology: 'Svelte, Node' });
	assert.deepEqual(
		sentence.filter((part) => part.fact).map((part) => part.text),
		['Svelte', 'Node']
	);
});

test('leaves out what is missing', () => {
	assert.deepEqual(read({}), []);
	assert.deepEqual(read({ client: 'SSRA' }), ['Made for SSRA.']);
	assert.deepEqual(read({ year: '2025' }), ['Made in 2025.']);
	assert.deepEqual(read({ client: ' - ', services: 'n/a', technology: ' , ,' }), []);
	assert.deepEqual(linerNotes({ client: null, year: null, services: null, technology: null }), []);
});

test('lists one, two or more things', () => {
	assert.deepEqual(read({ technology: 'Svelte' }), ['Played on Svelte.']);
	assert.deepEqual(read({ technology: 'Svelte and Node' }), ['Played on Svelte and Node.']);
	assert.deepEqual(read({ technology: 'Svelte, Node, and GSAP.' }), [
		'Played on Svelte, Node and GSAP.'
	]);
	assert.deepEqual(read({ technology: 'Svelte;\nsvelte;; Node' }), ['Played on Svelte and Node.']);
});

test('keeps abbreviations and names in services as they are', () => {
	assert.deepEqual(read({ services: 'UX design, SEO, WordPress' }), [
		'Noah on UX design, SEO and WordPress.'
	]);
});

test('has a sentence for work without a client', () => {
	assert.deepEqual(read({ client: 'Self-initiated', year: '2024' }), ['Made for fun in 2024.']);
	assert.deepEqual(read({ client: 'personal project' }), ['Made for fun.']);
});

test('reads periods as periods', () => {
	const year = (value: string) => read({ client: 'SSRA', year: value })[0];
	assert.equal(year('2023-2025'), 'Made for SSRA from 2023 to 2025.');
	assert.equal(year('2024/25'), 'Made for SSRA from 2024 to 2025.');
	assert.equal(year('2023 – present'), 'Made for SSRA from 2023 to now.');
	assert.equal(year('2023 -'), 'Made for SSRA from 2023 to now.');
	assert.equal(year('since 2023'), 'Made for SSRA since 2023.');
	assert.equal(year('Spring 2025'), 'Made for SSRA in Spring 2025.');
	assert.equal(year('ongoing'), 'Made for SSRA (ongoing).');
});

test('does not end a sentence twice', () => {
	assert.deepEqual(read({ client: 'Lantern Inc.' }), ['Made for Lantern Inc.']);
	assert.deepEqual(read({ client: 'Lantern Inc.', year: '2025' }), [
		'Made for Lantern Inc. in 2025.'
	]);
});

test('only links to real addresses', () => {
	assert.equal(externalUrl('https://example.com/a'), 'https://example.com/a');
	assert.equal(externalUrl(' example.com '), 'https://example.com/');
	assert.equal(externalUrl('javascript:alert(1)'), null);
	for (const nothing of ['', ' ', '-', '#', 'n/a', 'coming soon', null, undefined]) {
		assert.equal(externalUrl(nothing), null);
	}
});

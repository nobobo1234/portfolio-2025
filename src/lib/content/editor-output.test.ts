import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BlogContentDocSchema } from './blog-content-schema';
import { ProjectContentDocSchema } from './project-content-schema';

// The editor writes every attribute it knows, with null for those that aren't set.
const doc = {
	type: 'doc',
	content: [
		{
			type: 'paragraph',
			content: [
				{
					type: 'text',
					text: 'a link',
					marks: [
						{
							type: 'link',
							attrs: { href: 'https://example.com', target: '_blank', rel: null, class: null }
						}
					]
				}
			]
		},
		{
			type: 'codeBlock',
			attrs: { language: null },
			content: [{ type: 'text', text: 'let a = 1;' }]
		}
	]
};

test('accepts links and code blocks the way the editor saves them', () => {
	assert.equal(ProjectContentDocSchema.safeParse(doc).success, true);
	assert.equal(BlogContentDocSchema.safeParse(doc).success, true);
});

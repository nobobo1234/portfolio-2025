interface ContentNode {
	type?: string;
	text?: string;
	content?: ContentNode[];
}

const WORDS_PER_MINUTE = 200;
const SHORTEST = 0.12;

function plainText(node: ContentNode): string {
	if (node.type === 'text') return node.text ?? '';
	if (node.type === 'hardBreak') return ' ';
	// Pieces of text in one paragraph can be parts of one word; blocks are always separate.
	return `${(node.content ?? []).map(plainText).join('')} `;
}

/** Counts the words in a post, given its rich text as JSON. */
export function countWords(contentJson: string): number {
	let doc: ContentNode;
	try {
		doc = JSON.parse(contentJson);
	} catch {
		return 0;
	}
	return plainText(doc).split(/\s+/).filter(Boolean).length;
}

export function readingMinutes(words: number): number {
	return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/** Length of the string under each post, as a share of the longest one. */
export function stringLengths(words: number[]): number[] {
	const longest = Math.max(1, ...words);
	const only = words.length === 1;
	return words.map((count) => (only ? 1 : Math.max(SHORTEST, count / longest)));
}

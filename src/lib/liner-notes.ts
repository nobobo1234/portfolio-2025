export interface Credits {
	client?: string | null;
	year?: string | null;
	services?: string | null;
	technology?: string | null;
}

/** Part of a sentence. Facts are the names and years, the rest are the words around them. */
export interface Part {
	text: string;
	fact: boolean;
}

type Sentence = Part[];

const NOTHING = /^([-–—./#?\s]*|n\/?a|none|nvt|n\.v\.t\.?|tbd|unknown)$/i;
const NO_CLIENT =
	/^(self[- ]?initiated|personal|personal project|own project|side project|myself)$/i;

const word = (text: string): Part => ({ text, fact: false });
const fact = (text: string): Part => ({ text, fact: true });

function clean(value: string | null | undefined): string {
	const text = (value ?? '').replace(/\s+/g, ' ').trim();
	return NOTHING.test(text) ? '' : text;
}

/** Splits "a, b and c" into its parts, without empty ones and duplicates. */
function split(value: string | null | undefined): string[] {
	const items = new Map<string, string>();
	for (const piece of (value ?? '').split(/[,;•|\n]|\s(?:and|&|\+)\s/i)) {
		const item = clean(piece)
			.replace(/^and\s+/i, '')
			.replace(/\.$/, '');
		if (item && !items.has(item.toLowerCase())) items.set(item.toLowerCase(), item);
	}
	return [...items.values()];
}

/** Puts commas and "and" between the items. */
function join(items: string[]): Sentence {
	return items.flatMap((item, i) => {
		if (i === 0) return [fact(item)];
		return [word(i === items.length - 1 ? ' and ' : ', '), fact(item)];
	});
}

/** "Copy support" becomes "copy support", while "UX design" and "WordPress" stay the same. */
function lowerFirst(text: string): string {
	return /^\p{Lu}\p{Ll}*(?!\S)/u.test(text) ? text[0].toLowerCase() + text.slice(1) : text;
}

function when(value: string | null | undefined): Sentence {
	const year = clean(value).replace(/\.$/, '');
	if (!year) return [];
	if (!/\d/.test(year)) return [word(' ('), fact(lowerFirst(year)), word(')')];

	const period = year.match(/^(\d{4})\s*(?:[-–—/]|to|until)\s*(\d{4}|\d{2}|\D*)$/i);
	if (period) {
		const [, start, end] = period;
		const until = /^\d{2}$/.test(end) ? start.slice(0, 2) + end : /\d/.test(end) ? end : 'now';
		return [word(' from '), fact(start), word(' to '), fact(until)];
	}

	if (/^(since|from|until|in)\s/i.test(year)) return [word(' '), fact(lowerFirst(year))];
	return [word(' in '), fact(year)];
}

function end(sentence: Sentence): Sentence {
	// "Inc." already brings its own full stop.
	return sentence[sentence.length - 1].text.endsWith('.') ? sentence : [...sentence, word('.')];
}

/** Turns the project data into sentences, like the notes on a record sleeve. */
export function linerNotes({ client, year, services, technology }: Credits): Sentence[] {
	const notes: Sentence[] = [];

	const name = clean(client);
	const date = when(year);
	const maker = !name
		? []
		: NO_CLIENT.test(name)
			? [word(' for '), fact('fun')]
			: [word(' for '), fact(name)];
	if (maker.length || date.length) notes.push(end([word('Made'), ...maker, ...date]));

	const roles = split(services).map(lowerFirst);
	if (roles.length) notes.push(end([word('Noah on '), ...join(roles)]));

	const instruments = split(technology);
	if (instruments.length) notes.push(end([word('Played on '), ...join(instruments)]));

	return notes;
}

/** A usable web address, or null when the field holds something else. */
export function externalUrl(value: string | null | undefined): string | null {
	const text = (value ?? '').trim();
	const address = /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) ? `https://${text}` : text;
	if (!/^https?:\/\/\S+$/i.test(address)) return null;
	return URL.canParse(address) ? new URL(address).href : null;
}

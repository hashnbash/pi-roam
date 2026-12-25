// What the reader asked in a conversation, and what came of it: the prompt rail's marks (prompt-rail.tsx). Read from the
// newest entries the page follows and from earlier pages, keeping only the words shown, never the entries: one page
// can weigh a megabyte.

import type { PersonId } from "@earendil-works/pi-roam/v1";
import { INPUT_ENTRY, inputAuthor, saidParts } from "@earendil-works/pi-roam/v1/harness";
import { ChatEntry } from "@earendil-works/pi-roam/v1/sessions";
import type { ConversationView, EntryRecord } from "@earendil-works/pi-roam/v1/web";

/** One of the reader's messages (an empty `text`: only pictures), and the last answer before their next one. */
export type Prompt = { readonly entry: number; readonly text: string; readonly reply: string | undefined };

type Line = { readonly entry: number; readonly from: "reader" | "agent"; readonly text: string };

/** An unbroken stretch of a conversation, up to its newest entry. */
export type Stretch = {
	readonly lines: readonly Line[];
	readonly newest: number;
	/** The newest entry not read yet; none once the conversation's start is reached. */
	readonly before: number | undefined;
	/** How many earlier pages were read. */
	readonly pages: number;
};

/** More than a card shows. */
const WORDS = 600;

/** `known` with the entries `view` adds; begun anew where `view` doesn't continue it (a long time away). */
export function withView(known: Stretch | undefined, view: ConversationView, reader: PersonId | undefined): Stretch {
	const newest = view.entries.at(-1)?.id ?? view.before ?? 0;
	if (known === undefined || (view.before ?? 0) > known.newest)
		return { lines: linesOf(view.entries, reader), newest, before: view.before, pages: 0 };
	if (newest <= known.newest) return known;
	const fresh = view.entries.filter((entry) => entry.id > known.newest);
	return { ...known, lines: [...known.lines, ...linesOf(fresh, reader)], newest };
}

/** `known` with the page of entries (oldest first) up to its `before`; `more`: others lie before them. */
export function withEarlier(
	known: Stretch,
	entries: readonly EntryRecord[],
	more: boolean,
	reader: PersonId | undefined,
): Stretch {
	const oldest = entries[0]?.id;
	return {
		...known,
		lines: [...linesOf(entries, reader), ...known.lines],
		before: more && oldest !== undefined ? oldest - 1 : undefined,
		pages: known.pages + 1,
	};
}

/** The reader's messages in `known`, oldest first. */
export function promptsOf(known: Stretch): readonly Prompt[] {
	const prompts: Prompt[] = [];
	for (const { entry, from, text } of known.lines) {
		if (from === "reader") prompts.push({ entry, text, reply: undefined });
		else if (prompts.length > 0) prompts.push({ ...prompts.pop()!, reply: text });
	}
	return prompts;
}

function linesOf(entries: readonly EntryRecord[], reader: PersonId | undefined): Line[] {
	const lines: Line[] = [];
	for (const entry of entries) {
		const said = saidBy(entry, reader);
		if (said !== undefined) lines.push({ entry: entry.id, from: "reader", text: cut(said) });
		else if (entry.kind === "pi.assistant") {
			const text = cut(textOf(entry.model?.[0]?.content));
			if (text !== "") lines.push({ entry: entry.id, from: "agent", text });
		}
	}
	return lines;
}

/** What the reader said in `entry`; none where it is no message, or someone else's. */
function saidBy(entry: EntryRecord, reader: PersonId | undefined): string | undefined {
	if (ChatEntry.is(entry)) return entry.data.author.person === reader ? entry.data.said : undefined;
	// A plugin's own message (a page's send) has an author too, but its words are the plugin's to draw.
	if (entry.kind !== INPUT_ENTRY) return undefined;
	const author = inputAuthor(entry);
	if (author?.kind !== "person" || author.person !== reader) return undefined;
	const content = entry.model?.[0]?.content;
	return Array.isArray(content) ? textOf(saidParts<unknown>(content, entry)) : "";
}

function textOf(content: unknown): string {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	return (content as { type: string; text?: string }[])
		.flatMap((part) => (part.type === "text" ? [part.text ?? ""] : []))
		.join("\n\n");
}

function cut(text: string) {
	const words = text.trim();
	return words.length > WORDS ? `${words.slice(0, WORDS)}…` : words;
}

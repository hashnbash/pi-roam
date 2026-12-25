// A mark for each message the reader sent, down the left of a session's transcript: pointed at, it shows the message and
// what came of it; pressed, it goes there. Pi Roam has no place for a plugin inside its transcript, so the rail is
// mounted with the session's commands (shortcuts.tsx) and drawn into the transcript's list, found by its marks.

import { Markdown } from "@earendil-works/elanor-markdown/react";
import { Tooltip } from "@earendil-works/elanor-react";
import type { PersonId } from "@earendil-works/pi-roam/v1";
import { AgentConversation } from "@earendil-works/pi-roam/v1/sessions";
import {
	type Access,
	type ConversationView,
	type EntryRecord,
	useAction,
	useHeld,
	useMe,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { type SessionCommandsProps, TranscriptEntryLink } from "@earendil-works/pi-roam/v1/web/transcript";
import { type MouseEvent, memo, type RefObject, useEffect, useEffectEvent, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { messages } from "./messages.ts";
import styles from "./prompt-rail.module.css";
import { type Prompt, promptsOf, type Stretch, withEarlier, withView } from "./prompts.ts";

/** The rail holds the newest marks that fit a window's height. */
const MOST_PROMPTS = 50;
/** It reads at most this many pages of `PAGE` entries back for them. */
const MOST_PAGES = 30;
const PAGE = 100;

type EntryId = EntryRecord["id"];
type Reader = Access<typeof AgentConversation, "read">;

/** The rail of the conversation shown in the session frame around `anchor`. */
export function PromptRail({
	session,
	conversation,
	anchor,
}: SessionCommandsProps & { readonly anchor: RefObject<HTMLElement | null> }) {
	const me = useMe();
	const hold = useHeld(AgentConversation, { session, conversation }, ["view"]);
	const reader = hold.kind === "ready" ? hold.held.can.read : undefined;
	// Durable's view, which the contract carries untyped; `null` until it arrived.
	const view = hold.kind === "ready" ? (hold.held.data.view as ConversationView | null | undefined) : undefined;
	const list = useList(anchor, conversation);
	if (me?.kind !== "person" || reader === undefined || !view || list === undefined) return null;
	return createPortal(
		<Read
			key={`${session}/${conversation}/${me.person}`}
			conversation={conversation}
			me={me.person}
			reader={reader}
			session={session}
			view={view}
		/>,
		list,
	);
}

/** The transcript's list on the page, which comes and goes with loading and with its pane. */
function useList(anchor: RefObject<HTMLElement | null>, conversation: string) {
	const [list, setList] = useState<Element>();
	useEffect(() => {
		const frame = anchor.current?.closest("[data-coding-session]");
		if (!frame) return;
		let found: Element | undefined;
		const look = () => {
			// Runs with every change of the frame, streamed text too: nothing to look for while the list stands.
			if (found !== undefined && frame.contains(found)) return;
			found =
				frame.querySelector(`[data-transcript="${CSS.escape(conversation)}"] [data-transcript-scroller]`)
					?.parentElement ?? undefined;
			setList(found);
		};
		look();
		const changes = new MutationObserver(look);
		changes.observe(frame, { childList: true, subtree: true });
		return () => changes.disconnect();
	}, [anchor, conversation]);
	return list;
}

/** Reads back from `view` until there are marks enough. */
function Read(props: SessionCommandsProps & { me: PersonId; reader: Reader; view: ConversationView }) {
	const { session, conversation, me, reader, view } = props;
	const [read, setRead] = useState<Stretch>(() => withView(undefined, view, me));
	// The same stretch while the view brings no new entry, as while an answer streams.
	const known = withView(read, view, me);
	if (known !== read) setRead(known);
	const prompts = useMemo(() => promptsOf(known).slice(-MOST_PROMPTS), [known]);
	const { before, pages } = known;
	const wanted = prompts.length < MOST_PROMPTS && pages < MOST_PAGES ? before : undefined;
	const { overlap } = useAction(reader);
	const load = useEffectEvent((maxEntry: number) =>
		overlap((ctx) => reader.entries({ maxEntry: maxEntry as EntryId, order: "descending", limit: PAGE }, ctx)),
	);
	useEffect(() => {
		if (wanted === undefined) return;
		let current = true;
		void load(wanted).then((page) => {
			// A page that failed leaves the rail with the marks it has.
			if (!current || page.kind === "failed") return;
			const { items, more } = page.value;
			setRead((now) => (now.before === wanted ? withEarlier(now, items as EntryRecord[], more, me) : now));
		});
		return () => {
			current = false;
		};
	}, [wanted, me]);
	// One message is no conversation to find a way in.
	return prompts.length < 2 ? null : <Marks conversation={conversation} prompts={prompts} session={session} />;
}

const Marks = memo(function Marks({
	session,
	conversation,
	prompts,
}: SessionCommandsProps & { readonly prompts: readonly Prompt[] }) {
	const { t } = useMessages(messages);
	return (
		<nav aria-label={t("yourMessages")} className={styles.rail} data-owl-prompts="">
			<Tooltip.Provider closeDelay={0} delay={0}>
				<ol>
					{prompts.map(({ entry, text, reply }) => (
						<li key={entry}>
							<TranscriptEntryLink conversation={conversation} entry={entry as EntryId} session={session}>
								{(href) => (
									<Tooltip.Root>
										<Tooltip.Trigger
											render={
												// biome-ignore lint/a11y/useAnchorContent: named by its label.
												<a
													aria-label={text || t("picture")}
													data-pi-roam-reactivate=""
													href={href}
													onClick={(event) => goTo(event, entry)}
												/>
											}
										/>
										<Tooltip.Portal>
											<Tooltip.Positioner align="center" side="right">
												<Tooltip.Popup className={styles.card} data-owl-prompt="">
													<p className={styles.prompt}>{text || t("picture")}</p>
													{reply === undefined ? null : (
														<div className={styles.reply}>
															<Markdown text={reply} />
														</div>
													)}
												</Tooltip.Popup>
											</Tooltip.Positioner>
										</Tooltip.Portal>
									</Tooltip.Root>
								)}
							</TranscriptEntryLink>
						</li>
					))}
				</ol>
			</Tooltip.Provider>
		</nav>
	);
});

/** Scrolls to a message the transcript has drawn; any other is Pi Roam's to load, by its link. */
function goTo(event: MouseEvent<HTMLElement>, entry: number) {
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	const scroller = event.currentTarget
		.closest("[data-owl-prompts]")
		?.parentElement?.querySelector("[data-transcript-scroller]");
	const row = scroller?.querySelector(`[data-scroll-anchor="entry:${entry}"]`);
	if (!scroller || !row) return;
	event.preventDefault();
	// Clear of the fade over the list's top edge.
	scroller.scrollBy({ top: row.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 32 });
}

// Keeps a reader at a transcript's end unless they really scrolled up. Pi Roam follows only from the very end: a
// trackpad's nudge, a scroll back that stops just short of new text, or a message sent from there would leave the reader
// behind, with its arrow to the end showing.

import { useEffect } from "react";

/** A reader within this many pixels of the end is at the end. */
const NEAR = 64;
/** Marks a list whose reader is near its end: its arrow is hidden (theme.css). */
const NEAR_END = "data-owl-near-end";
/** How long Pi Roam's way to the end takes. */
const GLIDE = "--semantic-transition-movement-scroll-duration";

export function FollowEnd() {
	useEffect(() => {
		const stop = new AbortController();
		const met = new WeakSet<Element>();
		const meet = ({ target }: Event) => {
			if (!(target instanceof HTMLElement) || !target.matches("[data-transcript-scroller]") || met.has(target))
				return;
			met.add(target);
			follow(target, stop.signal);
		};
		// A scroll doesn't bubble, but its capture reaches the document.
		document.addEventListener("scroll", meet, { capture: true, signal: stop.signal });
		return () => stop.abort();
	}, []);
	return null;
}

/** Returns the reader of `list` to its end when they send a message, and when new content comes while they rest near it. */
function follow(list: HTMLElement, signal: AbortSignal) {
	const content = list.firstElementChild!;
	/** The content's height when the reader last moved. */
	let height = 0;
	const growth = new ResizeObserver(() => {
		if (list.scrollHeight > height) toEnd(list);
	});
	const moved = () => {
		growth.disconnect();
		height = list.scrollHeight;
		const below = content.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom;
		list.toggleAttribute(NEAR_END, below <= NEAR);
	};
	const rested = () => {
		if (list.hasAttribute(NEAR_END)) growth.observe(content);
	};
	const messages = () => [...content.querySelectorAll('[data-transcript-user="own"]')];
	let before = messages();
	const sending = new MutationObserver(() => {
		const now = messages();
		// One more, and the newest: an earlier page adds older ones, and a queued one taken up only changes its row.
		const sent = now.length > before.length && now.at(-1) !== before.at(-1);
		before = now;
		if (!sent) return;
		list.setAttribute(NEAR_END, "");
		toEnd(list);
	});
	moved();
	list.addEventListener("scroll", moved, { signal });
	list.addEventListener("scrollend", rested, { signal });
	sending.observe(content, { childList: true });
	signal.addEventListener("abort", () => {
		growth.disconnect();
		sending.disconnect();
		list.removeAttribute(NEAR_END);
	});
}

/** Puts `list` at its end, at once, and has Pi Roam follow it from there: by a press on its arrow, without the glide. */
function toEnd(list: HTMLElement) {
	list.scrollTop = list.scrollHeight;
	list.style.setProperty(GLIDE, "0ms");
	list.parentElement?.querySelector<HTMLElement>("[data-transcript-to-end] button")?.click();
	list.style.removeProperty(GLIDE);
}

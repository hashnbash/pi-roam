// Keys for a session's menu in the sidebar while it is open: P pins, R renames, A archives, ⌫ deletes (after Pi Roam's
// question). Pi Roam's items take no keys, so a press clicks the item, which keeps its own rules; an item the menu
// hasn't is no key. theme.css writes each key at its item's end.

import { useEffect } from "react";

const item = (id: string) => `[data-coding-action="pi.coding.${id}"]`;
const PIN = `${item("pin")}, ${item("unpin")}`;
/** A session's open menu: only a session can be pinned, so places keep their own keys (theme.css tells it the same way). */
const MENU = `:is([data-coding-menu], [data-coding-context-menu])[data-open]:has(${PIN})`;
/** Each key's item. */
const ITEMS = new Map([
	["p", PIN],
	["r", item("rename")],
	["a", item("archive")],
	["backspace", item("remove")],
	["delete", item("remove")],
]);

export function MenuKeys() {
	useEffect(() => {
		const stop = new AbortController();
		// At the capture, before the menu takes a letter for its search by first letters.
		document.addEventListener("keydown", press, { capture: true, signal: stop.signal });
		return () => stop.abort();
	}, []);
	return null;
}

function press(event: KeyboardEvent) {
	if (event.metaKey || event.ctrlKey || event.altKey) return;
	const wanted = ITEMS.get(event.key.toLowerCase());
	if (wanted === undefined) return;
	// The open menu wherever the focus is: a row just pinned or unpinned takes the focus back from it.
	const found = document.querySelector(MENU)?.querySelector<HTMLElement>(wanted);
	if (!found) return;
	event.preventDefault();
	event.stopPropagation();
	// A held key acts once, and an item whose call is out not again.
	if (!event.repeat && !found.hasAttribute("data-disabled")) found.click();
}

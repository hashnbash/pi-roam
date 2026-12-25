// The sidebar's toggle in the window's title bar, where it stays while the sidebar comes and goes. A browser has no
// title bar of the window's own: there Pi Roam's toggle, in the sidebar's foot, is left as it is.

import { Sidebar } from "@earendil-works/elanor-react";
import { useCommand, useKeyMatch, useMessages, useNarrowViewport } from "@earendil-works/pi-roam/v1/web";
import { TitleBarItem, useTitleRow } from "@earendil-works/pi-roam/v1/web/chrome";
import { useEffect, useRef } from "react";
import { SidebarIcon } from "./icons.tsx";
import { messages } from "./messages.ts";
import { owlPlugin } from "./plugin.ts";
import { toggleSidebar } from "./shortcuts.tsx";

/** Rendered inside the sidebar, which it toggles; the title bar shows it. */
export function SidebarToggle() {
	const { t } = useMessages(messages);
	const shared = useTitleRow() !== null;
	const phone = useNarrowViewport();
	const trigger = useRef<HTMLButtonElement>(null);
	useCommand(toggleSidebar, phone ? undefined : () => trigger.current?.click());
	// The composer consumes Mod+B before the page's bubbling command dispatcher sees it.
	// Only preempt this one binding while it is still assigned to Toggle sidebar.
	const matches = useKeyMatch(toggleSidebar);
	useEffect(() => {
		if (phone) return;
		const onKey = (event: KeyboardEvent) => {
			if (
				event.defaultPrevented ||
				event.isComposing ||
				event.keyCode === 229 ||
				event.key.toLowerCase() !== "b" ||
				event.altKey ||
				event.shiftKey ||
				!(event.metaKey || event.ctrlKey)
			)
				return;
			if (!(event.target instanceof Element) || !event.target.closest("[data-composer-field]") || !matches(event))
				return;
			event.preventDefault();
			event.stopPropagation();
			if (!event.repeat) trigger.current?.click();
		};
		document.addEventListener("keydown", onKey, true);
		return () => document.removeEventListener("keydown", onKey, true);
	}, [phone, matches]);
	if (phone) return null;

	return (
		<>
			<span hidden>
				<Sidebar.Trigger ref={trigger} aria-label={t("toggleSidebar")} />
			</span>
			{shared ? null : (
				<TitleBarItem id={owlPlugin.id("sidebar-toggle")}>
					<Sidebar.Trigger aria-label={t("toggleSidebar")}>
						<SidebarIcon />
					</Sidebar.Trigger>
				</TitleBarItem>
			)}
		</>
	);
}

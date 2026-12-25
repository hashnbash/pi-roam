import { PI_WORKSPACE } from "@earendil-works/pi-roam/v1";
import {
	type Command,
	SettingsIcon,
	type SidePartToken,
	useCommand,
	useLinks,
	useRegistry,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { FilesPane } from "@earendil-works/pi-roam/v1/web/files";
import { commandsAt } from "@earendil-works/pi-roam/v1/web/kit";
import { TerminalsPane } from "@earendil-works/pi-roam/v1/web/terminals";
import {
	type SessionCommandsProps,
	SessionParts,
	type SessionSide,
	useSessionSide,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { ChangesPaneToken } from "@earendil-works/pi-roam/v1/web/vcs";
import { useRef } from "react";
import { messages } from "./messages.ts";
import { owlPlugin } from "./plugin.ts";
import { PromptRail } from "./prompt-rail.tsx";

export const closeTab: Command = {
	id: owlPlugin.id("close-tab"),
	title: messages.message("closeTab"),
	keys: [{ key: "mod+w", platform: "mac" }],
};

export const openSettings: Command = {
	id: owlPlugin.id("settings"),
	title: messages.message("openSettings"),
	icon: SettingsIcon,
	keys: ["mod+,"],
};

export const toggleSidebar: Command = {
	id: owlPlugin.id("toggle-sidebar"),
	title: messages.message("toggleSidebar"),
	keys: ["mod+b"],
};

function panel<V>(token: SidePartToken<V>, action: Command) {
	return { part: token.part, action, open: (side: SessionSide) => side.open(token) };
}
export const panels = [
	panel(FilesPane, {
		id: owlPlugin.id("toggle-files"),
		title: messages.message("toggleFiles"),
		keys: ["mod+shift+e"],
	}),
	panel(ChangesPaneToken, {
		id: owlPlugin.id("toggle-changes"),
		title: messages.message("toggleChanges"),
		keys: ["mod+shift+g"],
	}),
	panel(TerminalsPane, {
		id: owlPlugin.id("toggle-terminal"),
		title: messages.message("toggleTerminal"),
		keys: ["ctrl+`"],
	}),
];

const INFO = ["info"] as const;

/** Handles Open settings for the page's whole life, so it works from every app: Pi Roam's own commands open only the
 * settings of the place shown. */
export function SettingsShortcut() {
	const links = useLinks();
	const pi = useWorkspace(PI_WORKSPACE, INFO);
	const info = pi.kind === "ready" ? pi.held.data.info : undefined;
	useCommand(
		openSettings,
		info?.present
			? () => links.open({ kind: "workspace", workspace: info.workspace }, { kind: "settings" })
			: undefined,
	);
	return null;
}

// SessionSide opens a tab but has no close method. Use only this session's active tab's own close
// control, never the generic Close side panel (which could close a different split).
export function togglePanel(frame: Element | null, part: string, open: () => void) {
	const pane = `side:${part}`;
	const close = frame?.querySelector<HTMLElement>(
		`[data-pane-tab="${pane}"][data-active] [data-pane-close="${pane}"], [data-coding-chip="${pane}"][data-active] [data-coding-chip-close="${pane}"]`,
	);
	if (close) close.click();
	else open();
}

// Mount at session scope, not in the transcript: shortcuts also work with focus in a side pane.
// Keep every side entry's native command handlers alongside the new ones.
export function SessionShortcuts(props: SessionCommandsProps) {
	const side = useSessionSide();
	const parts = useRegistry(SessionParts);
	const anchor = useRef<HTMLSpanElement>(null);
	// Let Pi Roam choose the focused tab (or the most recent panel from chat). Keep the
	// shortcut handled even with no panel, so the transcript itself is never closed.
	useCommand(
		closeTab,
		!side
			? undefined
			: () => {
					const close = commandsAt(anchor.current).find(({ command }) => command === "pi.coding.close-side-panel");
					return close?.handler.run(undefined);
				},
	);
	if (!side || !parts) return null;
	return (
		<>
			<span hidden ref={anchor} />
			<PromptRail anchor={anchor} conversation={props.conversation} session={props.session} />
			{parts.map((part) => {
				if (part.slot !== "side") return null;
				const Commands = part.commands;
				return Commands ? <Commands key={part.part} {...props} side={side} /> : null;
			})}
			{panels.map(({ part, action, open }) =>
				parts.some((p) => p.slot === "side" && p.part === part) ? (
					<Handler
						key={action.id}
						action={action}
						run={() =>
							togglePanel(anchor.current?.closest("[data-coding-session]") ?? null, part, () => open(side))
						}
					/>
				) : null,
			)}
		</>
	);
}
function Handler({ action, run }: { action: Command; run: () => void }) {
	useCommand(action, run);
	return null;
}

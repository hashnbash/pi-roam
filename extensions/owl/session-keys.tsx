// Mod+1 to Mod+9 open the sidebar's first nine sessions, counted from the top as it lists them: the pinned ones, each
// project's, then those in no project. A folded project's count too, so a fold moves no number: every level is held here,
// where Pi Roam holds only the open ones.

import { int, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { type Command, useCommand, useLinks } from "@earendil-works/pi-roam/v1/web";
import type { HeldLevel, LevelAnswer, RailModel, RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { useLayoutEffect, useState } from "react";
import { messages } from "./messages.ts";
import { owlPlugin } from "./plugin.ts";

export const openSession: Command<number> = {
	id: owlPlugin.id("open-session"),
	title: messages.message("openSession"),
	args: int({ min: 1 }),
	keys: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((at) => ({ key: `mod+${at}`, args: at })),
};

type Row = Extract<RailRow, { readonly kind: "workspace" }>;
/** Each place's rows, from the top; `undefined` while they load. */
type Levels = Map<WorkspaceId, readonly RailRow[] | undefined>;

/** Rendered inside the sidebar, over the tree it shows. Draws nothing. */
export function SessionKeys({ model }: { readonly model: RailModel }) {
	const links = useLinks();
	const [levels] = useState<Levels>(() => new Map());
	useCommand(openSession, (at) => {
		const sessions = sessionsOf(levels, model.root);
		// While a place loads, no number is sure yet.
		if (!sessions.every((row) => row !== undefined)) return;
		const pinned = sessions.filter(isPinned).toSorted((a, b) => touchedAt(b) - touchedAt(a));
		const session = [...pinned, ...sessions.filter((row) => !isPinned(row))][at - 1];
		if (session !== undefined) links.open({ kind: "workspace", workspace: session.workspace });
	});
	return <Level levels={levels} model={model} path={model.rootPath} workspace={model.root} />;
}

/** Keeps a place's rows in `levels`, and those of the places in it. */
function Level({
	levels,
	model,
	workspace,
	path,
}: {
	readonly levels: Levels;
	readonly model: RailModel;
	readonly workspace: WorkspaceId;
	readonly path: readonly WorkspaceId[];
}) {
	const rows = rowsOf(model, model.source.useLevel(workspace, path));
	useLayoutEffect(() => {
		levels.set(workspace, rows);
	});
	return rows?.map((row) =>
		isSession(row) ? null : (
			<Level key={row.workspace} levels={levels} model={model} path={row.path} workspace={row.workspace} />
		),
	);
}

/** A level's rows as Pi Roam draws them, its `sessions` before its `places`; none where it can't be read. */
function rowsOf(model: RailModel, level: LevelAnswer<HeldLevel>): readonly RailRow[] | undefined {
	if (level.kind === "loading") return undefined;
	if (level.kind !== "ready") return [];
	if (level.value.children === undefined) return undefined;
	const { sessions, places } = model.level(level.value);
	return [...sessions, ...places];
}

/** The sessions in `place` and below, from the top; an `undefined` among them for a place still loading. */
function sessionsOf(levels: Levels, place: WorkspaceId): readonly (Row | undefined)[] {
	return (
		levels.get(place)?.flatMap((row) => (isSession(row) ? [row] : sessionsOf(levels, row.workspace))) ?? [undefined]
	);
}

function isSession(row: RailRow): row is Row {
	return row.kind === "workspace" && row.workspaceKind === SessionWorkspace.name;
}

/** Whether Pi Roam lists `row` under Pinned, the last active first, in place of its project. Its mark has no export. */
function isPinned({ presence }: Row) {
	return presence.kind === "present" && presence.marks["pi.coding.pinned"] === true;
}

function touchedAt({ presence }: Row) {
	return presence.kind === "present" ? presence.touchedAt : 0;
}

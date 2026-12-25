// How the sidebar sorts: its projects, and each project's sessions. Kept per person on this device.

import { arr, obj, oneOf, type Static, str, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { usePageSlot, useSelection } from "@earendil-works/pi-roam/v1/web";
import type { RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { useMemo } from "react";
import { owlPlugin } from "./plugin.ts";
import { RecentSessions } from "./recent-sessions.ts";
import { owlWeb } from "./web-plugin.ts";

const Order = oneOf("name", "updated", "created");
export type Order = Static<typeof Order>;

/** The orders on offer. Pi Roam gives the rows in the first one, which stands until the person picks. */
export const PROJECT_ORDERS: readonly Order[] = ["name", "updated", "created"];
export const SESSION_ORDERS: readonly Order[] = ["updated", "created"];

/** The orders picked, by the place whose rows they sort: the sidebar's root for the projects, a project's own. */
const Picked = owlWeb.pageSlot<readonly { readonly place: WorkspaceId; readonly order: Order }[]>("orders", {
	initial: [],
	stored: { version: 1, schema: arr(obj({ place: str<WorkspaceId>(), order: Order })) },
});

/** The order picked for `place`, if any, and its change. */
export function useOrder(place: WorkspaceId): readonly [Order | undefined, (order: Order) => void] {
	const [picked, setPicked] = usePageSlot(Picked);
	return [
		picked.find((each) => each.place === place)?.order,
		(order) => setPicked([...picked.filter((each) => each.place !== place), { place, order }]),
	];
}

/**
 * Sorts the rows right in a place as picked there, in the sidebar rooted at `root`. The same function until an order or
 * what it reads changes.
 */
export function useSorted(root: WorkspaceId) {
	const [picked] = usePageSlot(Picked);
	const [projects] = useOrder(root);
	const recent = useSelection(RecentSessions, { workspace: root, screen: owlPlugin.id("sidebar") });
	// Read only where it sorts: a session at work changes it with every message.
	const sessions = projects === "updated" && recent.kind === "ready" ? recent.rows : undefined;
	return useMemo(() => {
		// The projects of the last updated sessions, as far as the list's first page goes: the others rank after them.
		const active = sessions?.map(({ parent }) => parent) ?? [];
		const rank = ({ workspace }: RailRow) => (active.includes(workspace) ? active.indexOf(workspace) : active.length);
		return (place: WorkspaceId, rows: readonly RailRow[]): readonly RailRow[] => {
			const order = picked.find((each) => each.place === place)?.order;
			if (order === "created") return rows.toSorted(newestMade);
			if (order === "updated" && place === root)
				return rows.toSorted((a, b) => rank(a) - rank(b) || newestMade(a, b));
			return rows;
		};
	}, [root, picked, sessions]);
}

/** Ids are UUIDv7s: their order is the order they were made in. */
function newestMade(a: RailRow, b: RailRow) {
	return a.workspace < b.workspace ? 1 : -1;
}

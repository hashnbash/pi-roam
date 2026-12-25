// What the sidebar changes in Pi Roam's tree: projects come before loose sessions and start open, and rows sort as the
// person picked. Folds are kept per person on this device.

import { bool, type Host, type Principal, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { slotOf, useHost, usePageSlot } from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { useMemo } from "react";
import { useSorted } from "./sorting.ts";
import { owlWeb } from "./web-plugin.ts";

/** Whether the person folded a project: each starts open, so a working session is always in sight. */
const Folded = owlWeb.pageSlot<boolean>("folded", {
	initial: false,
	stored: { version: 1, schema: bool() },
});

/** Opens or folds `project`. */
export function setOpen<P extends Principal>(host: Host<P>, project: WorkspaceId, open: boolean) {
	slotOf(host, Folded, project).set(!open);
}

/** `model` as the sidebar shows it (see the file's head). */
export function useProjectTree(model: RailModel): RailModel {
	const host = useHost();
	const sorted = useSorted(model.root);
	return useMemo(() => {
		const tree: RailModel = {
			...model,
			level: (held) => {
				const { workspace, places, sessions } = model.level(held);
				const top = workspace === model.root;
				// Pi Roam draws a level's `sessions`, then its `places`.
				return {
					workspace,
					sessions: top ? sorted(workspace, places) : places,
					places: top ? sessions : sorted(workspace, sessions),
				};
			},
		};
		// With all things shown, sessions fold too: there Pi Roam's own folding, closed at first, reads better.
		if (model.thingsShown === "all") return tree;
		return {
			...tree,
			state: { ...model.state, useOpening },
			toggle: (project, open) => setOpen(host, project, open),
		};
	}, [model, host, sorted]);
}

/** How `project` stands. */
function useOpening(project: WorkspaceId) {
	const [folded] = usePageSlot(Folded, project);
	return folded ? "folded" : "person";
}

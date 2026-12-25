// The sessions anywhere below a place, the last updated first: Pi Roam keeps no activity for a project itself.

import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { owlPlugin } from "./plugin.ts";

export const RecentSessions = owlPlugin.selection("recent-sessions", {
	kinds: [SessionWorkspace],
	depth: "below",
	sort: [{ by: "touchedAt", dir: "desc" }],
});

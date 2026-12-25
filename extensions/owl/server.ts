// The theme on the server: the list its sidebar sorts projects by.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { serveSelections } from "@earendil-works/pi-roam/v1/server";
import { RecentSessions } from "./recent-sessions.ts";

export default defineFacet((host) => {
	serveSelections(host, [RecentSessions]);
});

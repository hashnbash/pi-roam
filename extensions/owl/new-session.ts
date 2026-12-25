// Starting a session, as Pi Roam starts one anywhere: on its start screen.

import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { MakeElsewhere, useRegistry } from "@earendil-works/pi-roam/v1/web";

/** Opens the start screen at a place; `undefined` while no plugin offers one. */
export function useNewSession() {
	return useRegistry(MakeElsewhere)?.get(SessionWorkspace.name)?.open;
}

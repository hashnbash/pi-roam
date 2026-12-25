// The theme on the page: the look (theme.css), the sidebar, the shortcuts and the transcript following its end.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { Components, command, componentOf, pageHold } from "@earendil-works/pi-roam/v1/web";
import { CodingRailRows, RailView } from "@earendil-works/pi-roam/v1/web/coding";
import { SessionCommands } from "@earendil-works/pi-roam/v1/web/transcript";
import { FollowEnd } from "./follow-end.ts";
import { MenuKeys } from "./menu-keys.ts";
import { messages } from "./messages.ts";
import { ProjectControls } from "./project-row.tsx";
import { openSession } from "./session-keys.tsx";
import { closeTab, openSettings, panels, SessionShortcuts, SettingsShortcut, toggleSidebar } from "./shortcuts.tsx";
import { Sidebar } from "./sidebar.tsx";
import "./fonts.css";
import "./theme.css";

export default defineFacet((_host, self) => {
	command(self, closeTab);
	command(self, openSettings);
	command(self, toggleSidebar);
	command(self, openSession);
	for (const panel of panels) command(self, panel.action);
	self.contribute(Components, [
		componentOf(SessionCommands, SessionShortcuts, { replaces: true }),
		componentOf(RailView, Sidebar, { replaces: true }),
	]);
	self.contribute(CodingRailRows, [{ kind: Project.name, line: ProjectControls }]);
	pageHold(self, FollowEnd);
	pageHold(self, MenuKeys);
	pageHold(self, SettingsShortcut);
	self.contribute(Translations, messages.translations);
});

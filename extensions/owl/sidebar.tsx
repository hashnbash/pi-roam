// The coding app's sidebar: New, Search and Plugins, then every project with its sessions. It draws Pi Roam's own
// sections and rows, so menus, renaming, dragging and other plugins' additions keep working.

import { Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { useMessages, useMessageText } from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { type CSSProperties, useRef } from "react";
import { AddProject } from "./add-project.tsx";
import { messages } from "./messages.ts";
import { NewButton } from "./new-button.tsx";
import { useNewSession } from "./new-session.ts";
import { NoProject } from "./no-project.tsx";
import { Plugins } from "./plugins.tsx";
import { foldFromRow } from "./project-row.tsx";
import { useProjectTree } from "./project-tree.ts";
import { SessionKeys } from "./session-keys.tsx";
import styles from "./sidebar.module.css";
import { SidebarToggle } from "./sidebar-toggle.tsx";
import { SortMenu } from "./sort-menu.tsx";
import { PROJECT_ORDERS } from "./sorting.ts";

/** Pi Roam's section of places and sessions. */
const PLACES = "pi.coding.places";

export function Sidebar({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const text = useMessageText();
	const tree = useProjectTree(model);
	const { root, sections } = model;
	const facts = model.source.useFacts(root);
	const makes = facts.kind === "ready" ? facts.value.makes : [];
	const newSession = useNewSession();
	const placesSection = useRef<HTMLElement>(null);
	const canStart = newSession !== undefined && makes.includes(SessionWorkspace.name);
	return (
		<nav
			aria-label={t("sidebar")}
			className={styles.sidebar}
			onClickCapture={foldFromRow}
			style={
				{
					"--archived": JSON.stringify(t("archived")),
				} as CSSProperties
			}
		>
			<SidebarToggle />
			<SessionKeys model={tree} />
			<div className={styles.actions}>
				{canStart ? <NewButton model={model} open={newSession} canCreate={makes.includes(Project.name)} /> : null}
				{sections.map(({ slot, part, component: Section }) =>
					slot === "header" ? <Section key={part} model={model} root={root} /> : null,
				)}
				<Plugins />
			</div>
			{sections.map(({ slot, part, title, component: Section }) => {
				if (slot !== "body") return null;
				const places = part === PLACES;
				const heading = places ? t("projects") : title && text(title);
				return (
					<section className={styles.section} key={part} ref={places ? placesSection : undefined}>
						{heading === undefined ? null : (
							<div className={styles.heading}>
								<h3>{heading}</h3>
								{places ? (
									<span className={styles.controls}>
										<SortMenu label={t("sortProjects")} orders={PROJECT_ORDERS} place={root} />
										{makes.includes(Project.name) ? <AddProject root={root} /> : null}
									</span>
								) : null}
							</div>
						)}
						<Section model={tree} root={root} />
						{places ? (
							<NoProject section={placesSection} start={canStart ? () => newSession(root) : undefined} />
						) : null}
					</section>
				);
			})}
		</nav>
	);
}

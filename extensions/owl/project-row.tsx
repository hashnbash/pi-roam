// A project's row: a press folds it, and its controls sort its sessions and start a new one in it.

import { IconButton } from "@earendil-works/elanor-react";
import { AddIcon, useHost, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import type { MouseEvent } from "react";
import { messages } from "./messages.ts";
import { useNewSession } from "./new-session.ts";
import { setOpen } from "./project-tree.ts";
import styles from "./sidebar.module.css";
import { SortMenu } from "./sort-menu.tsx";
import { SESSION_ORDERS } from "./sorting.ts";

/**
 * A plain press anywhere on a project's row folds it or opens it, through the row's own fold button; its controls are
 * targets of their own. Pi Roam's row is a link to the project's page, still there for a press with a modifier.
 */
export function foldFromRow(event: MouseEvent) {
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	const link = (event.target as Element).closest('[data-coding-item-of="place"] > * > [data-coding-row]');
	const fold = link?.parentElement?.querySelector<HTMLElement>("[data-coding-fold]");
	if (!fold) return;
	event.preventDefault();
	fold.click();
}

export function ProjectControls({ row: { workspace: project, name } }: { readonly row: RailRow }) {
	const { t } = useMessages(messages);
	const host = useHost();
	const newSession = useNewSession();
	return (
		<span className={styles.controls}>
			<SortMenu label={t("sortSessions")} orders={SESSION_ORDERS} place={project} />
			{newSession === undefined ? null : (
				<IconButton
					aria-label={t("newSessionIn", name)}
					density="compact"
					hierarchy="tertiary"
					onClick={() => {
						setOpen(host, project, true);
						newSession(project);
					}}
				>
					<AddIcon />
				</IconButton>
			)}
		</span>
	);
}

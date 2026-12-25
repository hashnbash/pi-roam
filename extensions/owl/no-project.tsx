import { IconButton } from "@earendil-works/elanor-react";
import { AddIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type RefObject, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { messages } from "./messages.ts";
import styles from "./sidebar.module.css";

// Pi owns the list and offers no slot between projects and loose sessions. Keep our own
// list item before the first loose session, or at the end when there are none yet.
export function NoProject({
	section,
	start,
}: {
	section: RefObject<HTMLElement | null>;
	start: (() => void) | undefined;
}) {
	const { t } = useMessages(messages);
	const [item, setItem] = useState<HTMLLIElement>();
	const enabled = start !== undefined;
	useEffect(() => {
		const host = section.current;
		if (!host) return;
		const row = document.createElement("li");
		const sync = () => {
			const list = host.querySelector("[data-coding-places] > * > ul");
			const first = list?.querySelector(':scope > [data-coding-item-of="session"]') ?? null;
			if (!list || (!enabled && !first)) {
				row.remove();
				return;
			}
			if (row.parentElement !== list || row.nextElementSibling !== first) list.insertBefore(row, first);
		};
		setItem(row);
		sync();
		const observer = new MutationObserver(sync);
		observer.observe(host, { childList: true, subtree: true });
		return () => {
			observer.disconnect();
			row.remove();
		};
	}, [section, enabled]);
	return (
		item &&
		createPortal(
			<div className={styles.heading}>
				<h3>{t("noProject")}</h3>
				{start && (
					<IconButton aria-label={t("newWithoutProject")} density="compact" hierarchy="tertiary" onClick={start}>
						<AddIcon />
					</IconButton>
				)}
			</div>,
			item,
		)
	);
}

// The menu picking how a place's rows are sorted, out of sight until its row is pointed at.

import { IconButton } from "@earendil-works/elanor-react";
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { CheckIcon, Menu, useMessages } from "@earendil-works/pi-roam/v1/web";
import { SortIcon } from "./icons.tsx";
import { messages } from "./messages.ts";
import styles from "./sidebar.module.css";
import { type Order, useOrder } from "./sorting.ts";

export function SortMenu({
	place,
	orders,
	label,
}: {
	readonly place: WorkspaceId;
	readonly orders: readonly Order[];
	readonly label: string;
}) {
	const { t } = useMessages(messages);
	const [picked, setOrder] = useOrder(place);
	const order = picked ?? orders[0];
	return (
		<Menu.Root>
			<Menu.Trigger
				render={<IconButton aria-label={label} className={styles.sort} density="compact" hierarchy="tertiary" />}
			>
				<SortIcon />
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner align="end" sideOffset={4}>
					<Menu.Popup>
						{orders.map((each) => (
							<Menu.Item
								aria-current={each === order}
								closeOnClick
								icon={each === order ? <CheckIcon /> : <span />}
								key={each}
								onClick={() => setOrder(each)}
							>
								{t(each)}
							</Menu.Item>
						))}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}

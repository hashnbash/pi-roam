// Adds a project to the sidebar, named after the folder picked for it on this device.

import { IconButton } from "@earendil-works/elanor-react";
import { lastName, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { type MachineId, ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import {
	ErrorLine,
	useAction,
	useLinks,
	useMessages,
	useSheet,
	useThings,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { FolderPicker } from "@earendil-works/pi-roam/v1/web/files";
import { AddFolderIcon } from "./icons.tsx";
import { messages } from "./messages.ts";

const THIS_DEVICE = { kind: ThisDevice } as const;
const NO_READ = [] as const;

export function AddProject({ root }: { readonly root: WorkspaceId }) {
	const { t } = useMessages(messages);
	const links = useLinks();
	const sheet = useSheet();
	const place = useWorkspace(root, NO_READ);
	const devices = useThings(root, THIS_DEVICE);
	const make = place.kind === "ready" ? place.held.can.make : undefined;
	const action = useAction(make);
	// This device implements the machine interface: its thing's id is a machine's.
	const machine = devices.kind === "ready" ? (devices.rows[0]?.thing as MachineId | undefined) : undefined;
	if (make === undefined || machine === undefined) return null;

	const add = (folder: string) => {
		sheet.close();
		action.run(async (ctx) => {
			const project = { kind: Project.name, name: lastName(folder), input: { folder, machine } };
			const { workspace } = await make.makeWorkspace(project, ctx);
			links.open({ kind: "workspace", workspace });
		});
	};
	return (
		<>
			<IconButton
				aria-label={t("addProject")}
				density="compact"
				disabled={action.pending}
				hierarchy="tertiary"
				onClick={() => sheet.open("folder")}
			>
				<AddFolderIcon />
			</IconButton>
			<ErrorLine text={action.error} />
			{sheet.isOpen("folder") ? (
				<FolderPicker machine={machine} onClose={sheet.close} onPick={add} workspace={root} />
			) : null}
		</>
	);
}

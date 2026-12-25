// Owl's New opens the normal composer, but chooses its parent before the first send.
import { Button } from "@earendil-works/elanor-react";
import { lastName, sessionOf, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import type { Location } from "@earendil-works/pi-roam/v1/harness";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { AddIcon, ErrorLine, useAction, useMessages, usePageView, useWorkspace } from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { useConversationLocation, useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";
import { useLayoutEffect, useState } from "react";
import { messages } from "./messages.ts";

const NO_READ = [] as const;

type Props = { model: RailModel; open: (workspace: WorkspaceId) => void; canCreate: boolean };

export function NewButton(props: Props) {
	const page = usePageView();
	const path = page.kind === "app" ? page.path : [];
	const current = path.at(-1);
	const project = path.findLast((row) => row.kind === Project.name && row.present)?.workspace;
	if (current?.kind === SessionWorkspace.name)
		return <InSession {...props} session={current.workspace} project={project} />;
	return <AtPlace {...props} place={project ?? props.model.root} />;
}

function AtPlace({ place, ...props }: Props & { place: WorkspaceId }) {
	const nearest = useNearestDefaults(place);
	const choice = nearest.kind === "ready" ? nearest.defaults?.location : undefined;
	if (place === props.model.root && choice?.kind === "folder") return <ForFolder {...props} cwd={choice.location} />;
	return <New disabled={nearest.kind === "loading"} start={() => props.open(place)} />;
}

function InSession({ session, project, ...props }: Props & { session: WorkspaceId; project: WorkspaceId | undefined }) {
	const location = useConversationLocation(sessionOf(session), undefined);
	const cwd = location.kind === "ready" ? location.chosen : null;
	// Pi names a scratch folder after the session. Never reuse it for another chat.
	if (!cwd || lastName(cwd.folder) === session)
		return <New disabled={location.kind === "loading"} start={() => props.open(project ?? props.model.root)} />;
	return <ForFolder {...props} cwd={cwd} preferred={project} />;
}

function New({ disabled, start }: { disabled: boolean; start: () => void }) {
	const { t } = useMessages(messages);
	return (
		<Button hierarchy="tertiary" iconStart={<AddIcon />} disabled={disabled} onClick={start}>
			{t("newSession")}
		</Button>
	);
}

// An absent entry is still loading; null means unreadable. Don’t create a duplicate on an incomplete read.
type Folders = Map<WorkspaceId, Location | null>;
function ForFolder({
	model,
	open,
	canCreate,
	cwd,
	preferred,
}: Props & { cwd: Location; preferred?: WorkspaceId | undefined }) {
	const { root } = model;
	const level = model.source.useLevel(root, model.rootPath);
	const children = level.kind === "ready" ? level.value.children : undefined;
	const projects =
		children
			?.filter((child) => child.kind === Project.name && child.presence.kind === "present")
			.map((child) => child.workspace) ?? [];
	if (preferred && !projects.includes(preferred)) projects.push(preferred);
	const [folders, setFolders] = useState<Folders>(() => new Map());
	const place = useWorkspace(root, NO_READ);
	const make = place.kind === "ready" ? place.held.can.make : undefined;
	const action = useAction(make);
	const waiting =
		level.kind === "loading" || (level.kind === "ready" && !children) || projects.some((id) => !folders.has(id));
	const match = matchingProject(cwd, projects, folders, preferred);
	const start = () => {
		if (match) return open(match);
		if (!canCreate || !make || !children || projects.some((id) => !folders.get(id))) return open(root);
		action.run(async (ctx) => {
			const { workspace } = await make.makeWorkspace(
				{
					kind: Project.name,
					name: lastName(cwd.folder) || cwd.folder,
					input: { folder: cwd.folder, machine: cwd.machine },
				},
				ctx,
			);
			open(workspace);
		});
	};
	return (
		<>
			{projects.map((id) => (
				<ReadFolder key={id} project={id} update={setFolders} />
			))}
			<New disabled={waiting || place.kind === "loading" || action.pending} start={start} />
			<ErrorLine text={action.error} />
		</>
	);
}

function matchingProject(cwd: Location, projects: readonly WorkspaceId[], folders: Folders, preferred?: WorkspaceId) {
	const matches = (id: WorkspaceId) => {
		const at = folders.get(id);
		return at?.machine === cwd.machine && at.folder === cwd.folder;
	};
	return preferred && matches(preferred) ? preferred : projects.find(matches);
}

function ReadFolder({ project, update }: { project: WorkspaceId; update: (fn: (old: Folders) => Folders) => void }) {
	const nearest = useNearestDefaults(project);
	const choice = nearest.kind === "ready" && nearest.home === project ? nearest.defaults?.location : null;
	const folder = choice?.kind === "folder" ? choice.location : null;
	const loading = nearest.kind === "loading";
	useLayoutEffect(() => {
		if (loading) return;
		update((old) => new Map(old).set(project, folder));
		return () =>
			update((old) => {
				const next = new Map(old);
				next.delete(project);
				return next;
			});
	}, [project, folder, loading, update]);
	return null;
}

// The sidebar's Plugins: the plugins the owner installed, each opening its page. Pi Roam's own are left out.

import { Button, ButtonLink } from "@earendil-works/elanor-react";
import { ControlPlugins } from "@earendil-works/pi-roam/v1/control";
import {
	ChevronRightIcon,
	homePath,
	SettingsIcon,
	useHeld,
	useLinkHref,
	useMe,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { PluginsApp } from "@earendil-works/pi-roam/v1/web/chrome";
import { pluginIcon, usePluginWords } from "@earendil-works/pi-roam/v1/web/kit";
import { useState } from "react";
import { PlugIcon } from "./icons.tsx";
import { messages } from "./messages.ts";
import styles from "./sidebar.module.css";

const READ = ["plugins"] as const;

export function Plugins() {
	const { t } = useMessages(messages);
	const me = useMe();
	const owner = me?.kind === "person" && me.owner;
	const plugins = useHeld(ControlPlugins, owner ? {} : undefined, READ);
	const words = usePluginWords();
	const href = useLinkHref();
	const [open, setOpen] = useState(false);
	if (plugins.kind !== "ready") return null;
	const installed = plugins.held.data.plugins.rows.flatMap(({ origin, manifest }) =>
		origin === "earendil" || manifest === null ? [] : [manifest],
	);
	return (
		<>
			<Button aria-expanded={open} hierarchy="tertiary" iconStart={<PlugIcon />} onClick={() => setOpen(!open)}>
				{t("plugins")}
				<ChevronRightIcon aria-hidden className={styles.chevron} />
			</Button>
			{open ? (
				<div className={styles.nested}>
					{installed.map((manifest) => {
						const Icon = pluginIcon(manifest.icon);
						return (
							<ButtonLink
								hierarchy="tertiary"
								href={href(homePath(["plugin", manifest.name], PluginsApp))}
								iconStart={<Icon />}
								key={manifest.name}
							>
								{words(manifest).title}
							</ButtonLink>
						);
					})}
					<ButtonLink hierarchy="tertiary" href={href(homePath([], PluginsApp))} iconStart={<SettingsIcon />}>
						{t("managePlugins")}
					</ButtonLink>
				</div>
			) : null}
		</>
	);
}

// The maker of the plugin's page slots: only the page's `plugin` declares them.

import { plugin } from "@earendil-works/pi-roam/v1/web";
import { owlPlugin } from "./plugin.ts";

export const owlWeb = plugin(owlPlugin.name);

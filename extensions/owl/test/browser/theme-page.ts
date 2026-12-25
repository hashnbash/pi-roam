// A real page for the browser tests: a Pi with the theme, a scripted model and headless Chromium.

import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import {
	DESKTOP,
	type OpenedPage,
	openPage,
	owner,
	TEST_MODEL_PROVIDER,
	testModelProvider,
	thingsStore,
} from "@earendil-works/pi-roam/v1/testing";

export const COMPOSER = '[data-composer-field] [role="textbox"]';

type Script = Parameters<typeof testModelProvider>[1]["script"];

/** Opens the coding app, its model answering with `script`; `close` ends it all. */
export async function openTheme(script: Script) {
	const theme = await mkdtemp(join(tmpdir(), "pi-roam-owl-"));
	// Without its packages: they hold Pi Roam's own plugins, and no plugin may hold another.
	await cp(fileURLToPath(new URL("../../", import.meta.url)), theme, {
		recursive: true,
		filter: (path) => !path.includes("node_modules"),
	});
	const page = await openPage({ plugins: [theme, TEST_MODEL_PROVIDER], as: owner, viewport: DESKTOP }, context);
	const close = async () => {
		await page.close(context);
		await rm(theme, { recursive: true });
	};
	try {
		const { pi } = await thingsStore(page.server.host, context);
		await testModelProvider(page.server, { workspace: pi, by: page.as, script }, context);
		await openApp(page);
	} catch (error) {
		await close();
		throw error;
	}
	return { page, close };
}

/** Opens the coding app's start screen, ready to write in. */
export async function openApp(page: OpenedPage) {
	await page.open("/?app=pi.coding.app");
	await page.browser.wait(`document.querySelector('${COMPOSER}') !== null`);
}

/** Presses a key; `modifiers` as DevTools counts them: Ctrl 2, Cmd 4, Shift 8. */
export async function press(
	page: OpenedPage,
	key: string,
	options: { readonly code?: string; readonly modifiers?: number; readonly autoRepeat?: boolean } = {},
) {
	for (const type of ["rawKeyDown", "keyUp"])
		await page.browser.call("Input.dispatchKeyEvent", { type, key, ...options });
}

/** The platform's command key: Cmd on a Mac, else Ctrl. */
export async function mod(page: OpenedPage) {
	return (await page.browser.evaluate<boolean>(`/Mac/.test(navigator.platform)`)) ? 4 : 2;
}

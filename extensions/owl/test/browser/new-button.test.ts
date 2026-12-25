import { it } from "node:test";
import { BACKGROUND_CONTEXT as context, lastName } from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { OneThing } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { BROWSER_SKIP, thingsStore } from "@earendil-works/pi-roam/v1/testing";
import { COMPOSER, openTheme } from "./theme-page.ts";

it("New from a loose chat creates a project for its folder, then reuses it", { skip: BROWSER_SKIP }, async () => {
	const { page, close } = await openTheme(["Hello."]);
	try {
		await page.browser.wait(`!!document.querySelector('[aria-label="New session without a project"]')`);
		const folder = process.cwd();
		const { host } = page.server;
		const store = await thingsStore(host, context);
		const device = await host.get(OneThing, { kind: ThisDevice.name }, context);
		const machine = device.thing.value;
		device.release();
		await store.makeWorkspace(
			{
				workspace: store.pi,
				kind: SessionWorkspace.name,
				name: "Loose chat",
				input: { location: { kind: "folder", location: { machine, folder } } },
				by: { kind: "person", person: page.as.person },
			},
			context,
		);
		const { browser } = page;
		const loose = `[...document.querySelectorAll('[data-coding-row-name]')].find(el=>el.textContent==='Loose chat')`;
		const button = `[...document.querySelectorAll('button')].find(el=>el.textContent.trim()==='New')`;
		await browser.wait(`!!${loose}`);
		await browser.evaluate(`${loose}.click()`);
		await browser.wait(`!!document.querySelector('[data-transcript-scroller]') && ${button}?.disabled===false`);
		await browser.evaluate(`${button}.click()`);
		const project = `document.querySelector('[aria-label="New session in ${lastName(folder)}"]')`;
		await browser.wait(`!!${project} && location.pathname.includes('~new/')`);
		const route = await browser.evaluate<string>("location.pathname");
		await browser.type(COMPOSER, "Hello");
		await browser.enter();
		await browser.wait(`!!document.querySelector('[data-transcript-answer]') && ${button}?.disabled===false`);
		await browser.evaluate(`${button}.click()`);
		await browser.wait(`location.pathname===${JSON.stringify(route)}`);
		// Back in the original chat, the project must also be found without a project ancestor.
		await browser.evaluate(`${loose}.click()`);
		await browser.wait(`!!document.querySelector('[data-transcript-scroller]') && ${button}?.disabled===false`);
		await browser.evaluate(`${button}.click()`);
		await browser.wait(`location.pathname===${JSON.stringify(route)}`);
	} finally {
		await close();
	}
});

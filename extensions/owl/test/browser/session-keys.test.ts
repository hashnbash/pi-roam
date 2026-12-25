// Opening sessions by number in a real page: a Pi with the theme, a scripted model and headless Chromium.

import { after, before, describe, it } from "node:test";
import { BROWSER_SKIP, type OpenedPage } from "@earendil-works/pi-roam/v1/testing";
import { COMPOSER, mod, openApp, openTheme, press } from "./theme-page.ts";

const ROW = "[data-coding-row]";
const DRAFT = "Unsent draft";

let page: OpenedPage;
let close: (() => Promise<void>) | undefined;

/** Opens session `at` and waits until its message shows. */
async function opens(at: number, message: string) {
	await press(page, String(at), { code: `Digit${at}`, modifiers: await mod(page) });
	await page.browser.wait(
		`document.querySelector('[data-transcript-user="own"]')?.textContent.includes(${JSON.stringify(message)})`,
	);
}

describe("sessions by number", { skip: BROWSER_SKIP }, () => {
	before(async () => {
		({ page, close } = await openTheme(["Hello."]));
		for (const [at, message] of ["First", "Second", "Third"].entries()) {
			await openApp(page);
			await page.browser.type(COMPOSER, message);
			await page.browser.enter();
			await page.browser.wait(`document.querySelectorAll("${ROW}").length === ${at + 1}`);
			await page.browser.wait(`document.querySelector("[data-transcript-answer]") !== null`);
		}
	});
	after(() => close?.());

	it("opens them from a message being written, the draft kept", async () => {
		await page.browser.type(COMPOSER, DRAFT);
		await opens(3, "First");
		await opens(2, "Second");
		await opens(1, "Third");
		await page.browser.wait(`document.querySelector('${COMPOSER}')?.textContent === ${JSON.stringify(DRAFT)}`);
	});

	it("opens them with the sidebar out of sight", async () => {
		await press(page, "b", { code: "KeyB", modifiers: await mod(page) });
		await page.browser.wait(`document.querySelector("[data-coding-sidebar][data-collapsed]") !== null`);
		await opens(2, "Second");
		await press(page, "b", { code: "KeyB", modifiers: await mod(page) });
		await page.browser.wait(`document.querySelector("[data-coding-sidebar][data-collapsed]") === null`);
	});

	it("counts the pinned sessions first, as listed, and once", async () => {
		const pinned = `document.querySelectorAll("[data-coding-pinned-item]").length`;
		const pin = `document.querySelector('[data-coding-action="pi.coding.pin"]')`;
		// The tree's last session each time: First, then Second.
		for (const count of [1, 2]) {
			await page.browser.wait(`document.querySelector("[data-coding-menu]") === null`);
			await page.browser.evaluate(
				`[...document.querySelectorAll("${ROW}")].at(-1).parentElement.querySelector("[data-coding-more]").click()`,
			);
			await page.browser.wait(`${pin} !== null`);
			await page.browser.evaluate(`${pin}.click()`);
			await page.browser.wait(`${pinned} === ${count}`);
		}
		await opens(1, "Second");
		await opens(2, "First");
		await opens(3, "Third");
	});
});

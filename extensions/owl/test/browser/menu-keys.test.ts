// The keys of a session's menu in a real page: a Pi with the theme, a scripted model and headless Chromium.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { BROWSER_SKIP, type OpenedPage } from "@earendil-works/pi-roam/v1/testing";
import { COMPOSER, openTheme, press } from "./theme-page.ts";

const ROW = "[data-coding-row]";
const MENU = ":is([data-coding-menu], [data-coding-context-menu])";
const has = (selector: string) => `document.querySelector('${selector}') !== null`;
const item = (id: string) => `${MENU} [data-coding-action="pi.coding.${id}"]`;

let page: OpenedPage;
let close: (() => Promise<void>) | undefined;

/** Opens the session's menu by a right click, or by its ⋯, and waits until its items show. */
async function openMenu(by: "right" | "more" = "right") {
	await page.browser.wait(`!${has(MENU)}`);
	const { x, y } = await page.browser.box(ROW);
	const at = { x: x + 20, y: y + 8 };
	await page.browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", ...at });
	if (by === "more") await page.browser.evaluate(`document.querySelector("[data-coding-more]").click()`);
	else
		for (const type of ["mousePressed", "mouseReleased"])
			await page.browser.call("Input.dispatchMouseEvent", { type, ...at, button: "right", clickCount: 1 });
	await page.browser.wait(has(`${item("pin")}, ${item("unpin")}`));
}

describe("a session's menu", { skip: BROWSER_SKIP }, () => {
	before(async () => {
		({ page, close } = await openTheme(["Hello."]));
		await page.browser.type(COMPOSER, "Hi");
		await page.browser.enter();
		await page.browser.wait(has("[data-transcript-answer]"));
		await page.browser.wait(has(ROW));
	});
	after(() => close?.());

	it("shows each key beside its item", async () => {
		await openMenu("more");
		const shown = (id: string) =>
			page.browser.evaluate<string>(
				`getComputedStyle(document.querySelector('${item(id)}'), "::after").content.split('"')[1] ?? ""`,
			);
		assert.deepEqual(await Promise.all(["pin", "rename", "archive", "remove", "settings"].map(shown)), [
			"P",
			"R",
			"A",
			"⌫",
			"",
		]);
		await press(page, "Escape");
	});

	it("pins and unpins with P, from ⋯ and from a right click", async () => {
		await openMenu("more");
		await press(page, "p");
		await page.browser.wait(has(`[data-coding-pinned] ${ROW}`));
		await openMenu();
		await press(page, "P");
		await page.browser.wait(`!${has(`[data-coding-pinned] ${ROW}`)}`);
	});

	it("renames with R", async () => {
		await openMenu();
		await press(page, "r");
		await page.browser.wait(`document.activeElement.closest("[data-coding-rail-scroll]") !== null
			&& document.activeElement.matches("input, textarea, [contenteditable]")`);
		await press(page, "Escape");
		await page.browser.wait(`!document.activeElement.matches("input, textarea")`);
	});

	it("asks before it deletes with ⌫", async () => {
		await openMenu();
		await press(page, "Backspace");
		await page.browser.wait(has('[role="dialog"], [role="alertdialog"]'));
		assert.ok(await page.browser.evaluate(has(ROW)));
		await press(page, "Escape");
		await page.browser.wait(`!${has('[role="dialog"], [role="alertdialog"]')}`);
	});

	it("leaves a held key, a key with a modifier and a closed menu alone", async () => {
		await press(page, "a");
		await openMenu();
		await press(page, "a", { autoRepeat: true });
		await press(page, "a", { modifiers: 2 });
		await new Promise((rest) => setTimeout(rest, 500));
		assert.ok(await page.browser.evaluate(has(item("archive"))));
		assert.ok(await page.browser.evaluate(has(ROW)));
		await press(page, "Escape");
	});

	it("archives with A", async () => {
		await openMenu();
		await press(page, "a");
		await page.browser.wait(`!${has(ROW)}`);
	});
});

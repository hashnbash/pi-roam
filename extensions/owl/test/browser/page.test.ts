// What only a real page shows: the transcript following its end, and the shortcuts. A Pi with the theme, a scripted
// model and headless Chromium.

import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { BROWSER_SKIP, callAnswer, type OpenedPage } from "@earendil-works/pi-roam/v1/testing";
import { COMPOSER, mod, openTheme, press } from "./theme-page.ts";

const LIST = 'document.querySelector("[data-transcript-scroller]")';
const ANSWERS = 'document.querySelectorAll("[data-transcript-answer]").length';
/** How many pixels of the transcript are below the reader. */
const BELOW = `(${LIST}.scrollHeight - ${LIST}.clientHeight - ${LIST}.scrollTop)`;
const MESSAGES = `document.querySelectorAll('[data-transcript-user="own"]').length`;
const ARROW = `getComputedStyle(document.querySelector("[data-transcript-to-end]")).visibility === "visible"`;
/** Each message's answer: a command giving the reader time to scroll, then a text taller than the window. */
const SCRIPT = Array.from({ length: 20 }, () => [
	callAnswer("bash", { command: "sleep 3" }),
	Array.from({ length: 40 }, (_, line) => `Paragraph ${line + 1} of a long answer.`).join("\n\n"),
]).flat();

let page: OpenedPage;
let close: (() => Promise<void>) | undefined;

/** Sends a message and waits until it shows; the answer it answers with waits for the answer's text. */
async function send() {
	const count = (what: string) => page.browser.evaluate<number>(what);
	const [messages, answers] = [await count(MESSAGES), await count(ANSWERS)];
	await page.browser.type(COMPOSER, "Go on");
	await page.browser.enter();
	await page.browser.wait(`${MESSAGES} > ${messages}`);
	return () => page.browser.wait(`${ANSWERS} > ${answers}`);
}

/** Turns the wheel over the transcript by `pixels` (up: negative); what is below the reader once it rests. */
async function wheel(pixels: number) {
	const { x, y } = await page.browser.box("[data-transcript-scroller]");
	await page.browser.call("Input.dispatchMouseEvent", {
		type: "mouseWheel",
		x: x + 100,
		y: y + 100,
		deltaX: 0,
		deltaY: pixels,
	});
	return below();
}

/** What is below the reader once the transcript stood still for a while. */
function below() {
	return page.browser.evaluate<number>(`new Promise((rest) => {
		let last;
		const look = () => {
			const top = ${LIST}.scrollTop;
			if (top === last) return rest(${BELOW});
			last = top;
			setTimeout(look, 400);
		};
		look();
	})`);
}

describe("on a real page", { skip: BROWSER_SKIP }, () => {
	before(async () => {
		({ page, close } = await openTheme(SCRIPT));
		await (await send())();
	});
	after(() => close?.());

	describe("the transcript", () => {
		beforeEach(async () => {
			assert.ok((await wheel(100_000)) <= 4, "each case starts at the end");
		});

		it("follows from the end", async () => {
			const answered = await send();
			await answered();
			assert.ok((await below()) <= 4);
		});

		it("follows a reader near the end, without the arrow", async () => {
			const answered = await send();
			await wheel(-40);
			assert.equal(await page.browser.evaluate(ARROW), false);
			await answered();
			assert.ok((await below()) <= 4);
		});

		it("follows a reader who comes back and stops just short of the end", async () => {
			const answered = await send();
			assert.ok((await wheel(-300)) > 200);
			await wheel(260);
			await answered();
			assert.ok((await below()) <= 4);
		});

		it("leaves a reader further up where they are, with the arrow", async () => {
			const answered = await send();
			assert.equal(Math.round(await wheel(-600)), 600);
			const top = await page.browser.evaluate<number>(`${LIST}.scrollTop`);
			await answered();
			assert.ok((await below()) > 600);
			assert.equal(await page.browser.evaluate<number>(`${LIST}.scrollTop`), top);
			assert.equal(await page.browser.evaluate(ARROW), true);
		});

		it("leaves a small scroll up alone while nothing new comes", async () => {
			assert.equal(Math.round(await wheel(-40)), 40);
		});

		it("goes to the end with a message sent from further up, and follows its answer", async () => {
			assert.equal(Math.round(await wheel(-600)), 600);
			const answered = await send();
			assert.ok((await below()) <= 4);
			assert.equal(await page.browser.evaluate(ARROW), false);
			await answered();
			assert.ok((await below()) <= 4);
		});
	});

	it("toggles session panels and the sidebar by keyboard", async () => {
		const command = await mod(page);
		for (const [key, code, modifiers, selector] of [
			["E", "KeyE", command | 8, '[data-pane-tab="side:pi.files.pane"]'],
			["G", "KeyG", command | 8, '[data-pane-tab="side:pi.vcs.changes"]'],
			["`", "Backquote", 2, '[data-pane-tab="side:pi.terminals.pane"]'],
			["b", "KeyB", command, "[data-coding-sidebar][data-collapsed]"],
		] as const) {
			for (const visible of [true, false]) {
				await press(page, key, { code, modifiers });
				await page.browser.wait(`Boolean(document.querySelector('${selector}')) === ${visible}`);
			}
		}
	});

	it("closes only the focused panel with Cmd+W, never the transcript", async () => {
		if ((await mod(page)) !== 4) return;
		const closeTab = () => press(page, "w", { code: "KeyW", modifiers: 4 });
		const files = `document.querySelector('[data-pane-tab="side:pi.files.pane"]')`;
		const changes = `document.querySelector('[data-pane-tab="side:pi.vcs.changes"]')`;
		await press(page, "E", { code: "KeyE", modifiers: 12 });
		await page.browser.wait(`${files} !== null`);
		const terminal = `document.querySelector('[data-pane-tab="side:pi.terminals.pane"]')`;
		await press(page, "`", { code: "Backquote", modifiers: 2 });
		await page.browser.wait(`${terminal} !== null`);
		await closeTab();
		await page.browser.wait(`${terminal} === null`);
		assert.ok(await page.browser.evaluate(`Boolean(${files})`));
		await press(page, "G", { code: "KeyG", modifiers: 12 });
		await page.browser.wait(`${changes} !== null`);
		await closeTab();
		await page.browser.wait(`${changes} === null`);
		assert.ok(await page.browser.evaluate(`Boolean(${files})`));
		await closeTab();
		await page.browser.wait(`${files} === null`);
		await closeTab();
		assert.ok(await page.browser.evaluate(`Boolean(${LIST})`));
	});

	it("toggles the sidebar without changing the focused composer draft", async () => {
		const modifiers = await mod(page);
		await page.browser.type(COMPOSER, "Unsent draft");
		const field = `document.querySelector('${COMPOSER}')`;
		for (const collapsed of [true, false]) {
			await press(page, "b", { code: "KeyB", modifiers });
			await page.browser.wait(
				`Boolean(document.querySelector('[data-coding-sidebar][data-collapsed]')) === ${collapsed}`,
			);
			assert.ok(await page.browser.evaluate(`document.activeElement === ${field}`));
			assert.equal(await page.browser.evaluate(`${field}.textContent`), "Unsent draft");
		}
	});

	it("opens Pi Roam's settings by keyboard, from a message being written and from Home", async () => {
		const settings = `location.pathname.endsWith("settings")`;
		await page.browser.type(COMPOSER, "A draft");
		await press(page, ",", { code: "Comma", modifiers: await mod(page) });
		await page.browser.wait(settings);
		await page.open("/?app=pi.home.app");
		await page.browser.wait(`document.querySelector("[data-account]") !== null && !(${settings})`);
		await press(page, ",", { code: "Comma", modifiers: await mod(page) });
		await page.browser.wait(settings);
	});
});

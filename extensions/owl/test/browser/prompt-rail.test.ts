// The prompt rail in a real page: a Pi with the theme, a scripted model and headless Chromium.

import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { after, before, describe, it } from "node:test";
import { BROWSER_SKIP, type OpenedPage } from "@earendil-works/pi-roam/v1/testing";
import { COMPOSER, openTheme } from "./theme-page.ts";

const MARKS = 'document.querySelectorAll("[data-owl-prompts] a")';
const CARD = 'document.querySelector("[data-owl-prompt]")';
/** Enough messages that the transcript, which opens with its newest 30 rows, leaves the first ones out. */
const SENT = 20;
const LONG = Array.from({ length: 30 }, (_, line) => `Paragraph ${line + 1} of a long answer.`).join("\n\n");

let page: OpenedPage;
let close: (() => Promise<void>) | undefined;

/** Where message `text` is below the transcript's top edge; none while it isn't drawn. */
const topOf = (text: string) => `(() => {
	const row = [...document.querySelectorAll('[data-transcript-user="own"]')].find((row) => row.textContent.includes(${JSON.stringify(text)}));
	const list = document.querySelector("[data-transcript-scroller]");
	return row ? row.getBoundingClientRect().top - list.getBoundingClientRect().top : undefined;
})()`;
const inView = (text: string) => `${topOf(text)} >= 0 && ${topOf(text)} < 600`;

async function mouse(type: "mouseMoved" | "mousePressed" | "mouseReleased", mark: number) {
	const at = await page.browser.evaluate<{ x: number; y: number }>(
		`(() => { const box = ${MARKS}[${mark}].getBoundingClientRect(); return { x: box.x + 12, y: box.y + box.height / 2 }; })()`,
	);
	const button = type === "mouseMoved" ? "none" : "left";
	await page.browser.call("Input.dispatchMouseEvent", { type, ...at, button, clickCount: button === "left" ? 1 : 0 });
}

async function click(mark: number) {
	for (const type of ["mouseMoved", "mousePressed", "mouseReleased"] as const) await mouse(type, mark);
}

describe("the prompt rail", { skip: BROWSER_SKIP }, () => {
	before(async () => {
		({ page, close } = await openTheme([LONG]));
		for (let sent = 1; sent <= SENT; sent++) {
			await page.browser.type(COMPOSER, `Question ${sent}.`);
			await page.browser.enter();
			if (sent === 1) {
				await page.browser.wait(`document.querySelectorAll("[data-transcript-answer]").length > 0`);
				assert.equal(await page.browser.evaluate(`${MARKS}.length`), 0, "one message needs no rail");
			} else await page.browser.wait(`${MARKS}.length === ${sent}`);
		}
	});
	after(() => close?.());

	it("shows a message and its answer on hover", async () => {
		await mouse("mouseMoved", 4);
		await page.browser.wait(`${CARD}?.textContent.includes("Question 5.")`);
		await page.browser.wait(`${CARD}?.textContent.includes("Paragraph 1 of a long answer.")`);
		if (process.env.SHOT) {
			await page.browser.call("Emulation.setEmulatedMedia", {
				features: [{ name: "prefers-color-scheme", value: "dark" }],
			});
			await new Promise((rest) => setTimeout(rest, 500));
			const { data } = (await page.browser.call("Page.captureScreenshot", { format: "png" })) as { data: string };
			await writeFile(process.env.SHOT, Buffer.from(data, "base64"));
		}
	});

	it("stands clear of the messages", async () => {
		assert.ok(
			await page.browser.evaluate(`(() => {
				const rail = document.querySelector("[data-owl-prompts]").getBoundingClientRect();
				const text = document.querySelector("[data-transcript-answer]").getBoundingClientRect();
				return rail.width > 0 && rail.right <= text.left;
			})()`),
		);
	});

	it("scrolls to a message drawn, and leaves the address", async () => {
		const address = await page.browser.evaluate<string>("location.href");
		await click(SENT - 3);
		await page.browser.wait(inView(`Question ${SENT - 2}.`));
		assert.equal(await page.browser.evaluate("location.href"), address);
	});

	it("finds every message after a reload, and goes to one the transcript hasn't drawn", async () => {
		await page.open(await page.browser.evaluate<string>("location.pathname + location.search"));
		await page.browser.wait(`${MARKS}.length === ${SENT}`);
		assert.equal(await page.browser.evaluate(topOf("Question 1.")), undefined);
		await click(0);
		await page.browser.wait(inView("Question 1."));
		// And again, from the end: the address names the message already.
		await page.browser.evaluate(`document.querySelector("[data-transcript-to-end] button").click()`);
		await page.browser.wait(`document.querySelector("[data-transcript-to-end][data-shown]") === null`);
		await click(0);
		await page.browser.wait(inView("Question 1."));
	});
});

// The sidebar on page stand-ins: projects come first and start open, fold, sort and start sessions.

import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { BACKGROUND_CONTEXT as context, type EpochMs } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import { PageView, usePageView } from "@earendil-works/pi-roam/v1/web";
import { waitFor } from "@testing-library/dom";
import { RecentSessions } from "../recent-sessions.ts";
import theme from "../web.tsx";

const pi = ids.workspace("pi");
// Ids sort in the order they were made in, as Pi Roam's do: docs came before webshop.
const docs = ids.workspace("p1");
const webshop = ids.workspace("p2");
const session = (id: string, name: string, touchedAt: number) => ({
	workspace: ids.workspace(id),
	kind: SessionWorkspace.name,
	name,
	facts: { touchedAt: touchedAt as EpochMs },
});

function Page() {
	return <PageView current page={usePageView()} />;
}

const ALL = ["docs", "Install guide", "webshop", "Older, updated", "Newer", "Loose session"];

/** The names of the rows shown, from the top. */
function rows() {
	return [...document.querySelectorAll("[data-coding-row-name]")].map((row) => row.textContent);
}

let page: PageStandIns;
beforeEach(async () => {
	page = await pageStandIns(
		{
			tree: {
				workspace: pi,
				kind: ids.kind("pi.things.pi"),
				name: "Root",
				makes: [SessionWorkspace.name],
				children: [
					{ workspace: docs, kind: Project.name, name: "docs", children: [session("s3", "Install guide", 1)] },
					session("s0", "Loose session", 1),
					{
						workspace: webshop,
						kind: Project.name,
						name: "webshop",
						children: [session("s1", "Older, updated", 3), session("s2", "Newer", 2)],
					},
				],
			},
			selections: [
				{ selection: RecentSessions, workspace: pi, rows: ["s1", "s2", "s3", "s0"].map((id) => ids.workspace(id)) },
			],
			builtIns: ["things", "chrome", "commands", "sessions", "transcript", "mentions", "preferences", "coding"],
			facets: [{ name: "hashnbash.pi-roam-owl", facet: theme }],
			address: "/?app=pi.coding.app",
		},
		context,
	);
	page.render(<Page />);
});
afterEach(() => page.close(context));

it("lists projects first, open, then the sessions in none", async () => {
	await waitFor(() => assert.deepEqual(rows(), ALL));
	assert.deepEqual(page.errors, []);
});

it("folds a project by a press on its row, and opens it again by its fold", async () => {
	const address = location.href;
	await page.user.click(await page.screen.findByRole("link", { name: "webshop" }));
	await waitFor(() => assert.deepEqual(rows(), ["docs", "Install guide", "webshop", "Loose session"]));
	assert.equal(location.href, address, "the row opens no page");
	await page.user.click(page.screen.getByRole("button", { name: "Show what is in webshop" }));
	await waitFor(() => assert.deepEqual(rows(), ALL));
});

it("sorts a project's sessions by when they were made", async () => {
	const [, webshopSort] = await page.screen.findAllByRole("button", { name: "Sort sessions" });
	await page.user.click(webshopSort!);
	await page.user.click(await page.screen.findByRole("menuitem", { name: "Last created" }));
	await waitFor(() =>
		assert.deepEqual(rows(), ["docs", "Install guide", "webshop", "Newer", "Older, updated", "Loose session"]),
	);
});

it("sorts the projects by their latest session, by name and by when they were made", async () => {
	const projects = () => rows().filter((row) => row === "docs" || row === "webshop");
	const sortBy = async (order: string) => {
		await page.user.click(await page.screen.findByRole("button", { name: "Sort projects" }));
		await page.user.click(await page.screen.findByRole("menuitem", { name: order }));
	};
	await sortBy("Last updated");
	await waitFor(() => assert.deepEqual(projects(), ["webshop", "docs"]));
	await sortBy("Alphabetical");
	await waitFor(() => assert.deepEqual(projects(), ["docs", "webshop"]));
	await sortBy("Last created");
	await waitFor(() => assert.deepEqual(projects(), ["webshop", "docs"]));
});

it("starts a session in a project", async () => {
	await page.user.click(await page.screen.findByRole("button", { name: "New session in webshop" }));
	await waitFor(() => assert.ok(location.pathname.endsWith(`~new/${webshop}`)));
});

async function pressMod(key: number) {
	const mod = /Mac/.test(navigator.platform) ? "Meta" : "Control";
	await page.user.keyboard(`{${mod}>}${key}{/${mod}}`);
}

/** Presses Mod+`at`, and waits until session `id` is open. */
async function opens(at: number, id: string) {
	await pressMod(at);
	await waitFor(() => assert.ok(location.pathname.includes(ids.workspace(id)), location.pathname));
}

it("opens the sessions by number from the top, across projects, a folded one's too", async () => {
	await waitFor(() => assert.deepEqual(rows(), ALL));
	await opens(1, "s3");
	await opens(2, "s1");
	await opens(3, "s2");
	await opens(4, "s0");
	await page.user.click(await page.screen.findByRole("link", { name: "webshop" }));
	await waitFor(() => assert.deepEqual(rows(), ["docs", "Install guide", "webshop", "Loose session"]));
	await opens(3, "s2");
	const address = location.href;
	await pressMod(9);
	assert.equal(location.href, address, "no ninth session: nothing opens");
});

it("numbers the sessions in the order picked", async () => {
	const [, webshopSort] = await page.screen.findAllByRole("button", { name: "Sort sessions" });
	await page.user.click(webshopSort!);
	await page.user.click(await page.screen.findByRole("menuitem", { name: "Last created" }));
	await waitFor(() => assert.equal(rows()[3], "Newer"));
	await opens(2, "s2");
	await opens(3, "s1");
});

it("starts a projectless session from the No project heading", async () => {
	const add = await page.screen.findByRole("button", { name: "New session without a project" });
	const next = add.closest("li")?.nextElementSibling;
	assert.equal(next?.querySelector("[data-coding-row-name]")?.textContent, "Loose session");
	await page.user.click(add);
	await waitFor(() => assert.ok(location.pathname.endsWith(`~new/${pi}`), location.pathname));
});

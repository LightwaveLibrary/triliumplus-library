import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, test } from "node:test";

import { CATEGORIES } from "../lib/categories.mjs";
import { Catalog } from "../lib/catalog.mjs";
import { parseSubmission } from "../lib/form.mjs";
import { handleSubmission } from "../lib/submission.mjs";
import { makeExport, makeForm } from "./helpers.mjs";

let catalog, issue, labels, comments, closed, zip;

beforeEach(() => {
    const root = mkdtempSync(join(tmpdir(), "library-"));
    mkdirSync(join(root, "apps"));
    catalog = new Catalog(root);
    issue = { number: 7, state: "open", body: makeForm(), user: { login: "ann", id: 1 }, labels: [ { name: "app-submission" } ] };
    labels = new Set();
    comments = [];
    closed = false;
    zip = makeExport({ mime: "application/javascript;env=frontend" });
});

test("reads the form and reports each problem", () => {
    const { submission, problems } = parseSubmission(makeForm({ name: "Crème  Brûlée 2", contact: "ann@example.org" }).replaceAll("\n", "\r\n"));
    assert.deepEqual(problems, []);
    assert.deepEqual(submission, {
        id: "creme-brulee-2", name: "Crème Brûlée 2", description: "Works out how much liquid to draw.",
        category: "utilities", contact: "ann@example.org", saysScripts: "Yes", fileUrl: "https://github.com/user-attachments/files/123/app.zip"
    });

    const count = (values) => parseSubmission(makeForm(values)).problems.length;
    assert.equal(count({ name: "_No response_" }), 1);
    assert.equal(count({ name: "???" }), 1);
    assert.equal(count({ description: "Too short" }), 1);
    assert.equal(count({ category: "Games" }), 1);
    assert.equal(count({ category: "" }), 0);
    assert.equal(count({ contact: "ann@example.org?bcc=x" }), 1);
    assert.equal(count({ file: "https://evil.example/app.zip" }), 1);
    assert.equal(count({ file: "https://github.com/user-attachments/files/1/a.zip https://github.com/user-attachments/files/2/b.zip" }), 1);
    assert.equal(parseSubmission("").problems.length, 3);
    assert.equal(parseSubmission(makeForm({ name: "Calc\u202Eulator" })).submission.name, "Calculator");
});

test("waits for approval, then publishes and closes", async () => {
    assert.equal(await send("opened"), false);
    assert.ok(labels.has("waiting-for-review"));
    assert.equal(catalog.list().length, 0);

    assert.equal(await label("approved"), true);
    const [ app ] = catalog.list();
    assert.equal(app.id, "peptide-calculator");
    assert.equal(app.reviewed, true);
    assert.equal(app.scripts, "frontend");
    assert.equal(app.category, "utilities");
    assert.ok(closed && labels.has("published") && !labels.has("waiting-for-review"));
    assert.deepEqual(readFileSync(join(catalog.folder, app.id, "app.zip")), zip);

    const [ listed ] = catalog.toIndex("o/r").apps;
    assert.equal(listed.file, "apps/peptide-calculator/app.zip");
    assert.ok(!("authorId" in listed));
});

test("doesn't publish something other than what was checked", async () => {
    await send("opened");
    zip = makeExport({ mime: "application/javascript;env=backend" });
    assert.equal(await label("approved"), false);
    assert.equal(catalog.list().length, 0);
    assert.ok(!labels.has("approved"));
    assert.match(comments.at(-1), /changed after it was last checked/);

    assert.equal(await label("approved"), true);
});

test("publishes at once as not reviewed when set to", async () => {
    assert.equal(await send("opened", "immediately"), true);
    assert.equal(catalog.list()[0].reviewed, false);
    assert.equal(await label("approved", "immediately"), true);
    assert.equal(catalog.list()[0].reviewed, true);
});

test("explains what to fix, and says when the form and the zip disagree", async () => {
    zip = Buffer.from("not a zip archive, only text");
    await send("opened", "immediately");
    assert.ok(labels.has("needs-changes"));
    assert.match(comments[0], /isn't a zip archive/);

    zip = makeExport({ attributes: [ { type: "label", name: "widget", value: "" } ] });
    issue.body = makeForm({ scripts: "No" });
    assert.equal(await send("edited", "immediately"), true);
    assert.ok(!labels.has("needs-changes"));
    assert.match(comments[1], /doesn't need JavaScript, but/);
});

test("keeps the category of an app when an older form has none", async () => {
    await send("opened", "immediately");
    issue.body = makeForm({ category: "" });
    await send("edited", "immediately");
    assert.equal(catalog.list()[0].category, "utilities");

    issue.body = makeForm({ name: "Another App", category: "" });
    await send("edited", "immediately");
    assert.equal(catalog.get("another-app").category, "misc");
});

test("the form offers the categories of the library", () => {
    const form = readFileSync(".github/ISSUE_TEMPLATE/submit-app.yml", "utf8");
    assert.ok(form.includes(`options:\n${Object.values(CATEGORIES).map((label) => `        - ${label}\n`).join("")}`));
    for (const app of new Catalog(".").list()) {
        assert.ok(Object.hasOwn(CATEGORIES, app.category), app.id);
    }
});

test("lets only the same person update an app, and can remove it", async () => {
    await send("opened", "immediately");
    const first = issue;
    issue = { ...issue, number: 8, user: { login: "bob", id: 2 } };
    assert.equal(await send("opened", "immediately"), false);
    assert.match(comments.at(-1), /Someone else already published/);

    issue = { ...first, number: 9, user: { login: "ann-renamed", id: 1 } };
    assert.equal(await send("opened", "immediately"), true);
    assert.equal(catalog.list().length, 1);
    assert.equal(catalog.list()[0].issue, 9);

    assert.equal(await label("removed"), true);
    assert.equal(catalog.list().length, 0);
    assert.equal(await label("removed"), false);
});

test("ignores other issues, other labels and edits after publishing", async () => {
    issue.labels = [];
    assert.equal(await send("opened"), false);
    issue.labels = [ { name: "app-submission" } ];
    assert.equal(await label("published"), false);
    issue.state = "closed";
    assert.equal(await send("edited"), false);
    assert.deepEqual(comments, []);
});

function send(action, publish = "after-approval", label) {
    return handleSubmission({
        event: { action, issue, label }, config: { publish }, catalog, today: "2026-12-27",
        github: {
            download: async () => zip,
            comment: async (body) => comments.push(body),
            lastCheck: async () => comments.findLast((c) => c.includes("<!-- checked:")),
            addLabel: async (name) => labels.add(name),
            removeLabel: async (name) => labels.delete(name),
            close: async () => { closed = true; }
        }
    });
}

function label(name, publish) {
    labels.add(name);
    return send("labeled", publish, { name });
}

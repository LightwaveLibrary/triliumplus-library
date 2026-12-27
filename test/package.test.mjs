import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { inspectPackage } from "../lib/app-package.mjs";
import { Catalog } from "../lib/catalog.mjs";
import { makeExport, makeZip } from "./helpers.mjs";

test("every published app still passes the checks and matches its listing", () => {
    for (const app of new Catalog(".").list()) {
        const { scripts, noteCount, icon } = inspectPackage(readFileSync(`apps/${app.id}/app.zip`));
        assert.deepEqual({ scripts, noteCount, icon }, { scripts: app.scripts, noteCount: app.noteCount, icon: app.icon });
    }
});

test("reports which scripts an app uses", () => {
    const attribute = (name, value = "") => ({ attributes: [ { type: "label", name, value } ] });
    const cases = [
        [ {}, "none" ],
        [ attribute("disabled:widget"), "none" ],
        [ attribute("widget"), "frontend" ],
        [ attribute("run", "frontendStartup"), "frontend" ],
        [ attribute("run", "hourly"), "backend" ],
        [ attribute("customRequestHandler"), "backend" ],
        [ { mime: "application/javascript;env=frontend" }, "frontend" ],
        [ { mime: "application/javascript;env=backend" }, "backend" ],
        [ { children: [ { title: "Child", mime: "text/jsx" } ] }, "frontend" ]
    ];
    for (const [ note, expected ] of cases) {
        assert.equal(inspectPackage(makeExport(note)).scripts, expected, JSON.stringify(note));
    }

    const nested = makeExport({
        dirFileName: "App",
        children: [ { title: "Code", mime: "application/javascript;env=frontend", dataFileName: "Code.js" } ]
    }, { "App/Code.js": "await api.runOnBackend(() => 1);" });
    assert.equal(inspectPackage(nested).scripts, "backend");
});

test("refuses files that aren't a safe TriliumPlus export", () => {
    const cases = [
        [ Buffer.from("not a zip at all, just some text"), /isn't a zip/ ],
        [ makeZip({ "notes.txt": "x" }), /isn't a TriliumPlus export/ ],
        [ makeZip({ "!!!meta.json": "{" }), /can't be read/ ],
        [ makeZip({ "!!!meta.json": "null" }), /doesn't list any notes/ ],
        [ makeZip({ "!!!meta.json": '{"files":[]}' }), /doesn't contain any notes/ ],
        [ makeZip({ "!!!meta.json": '{"files":[{"title":"App"},{"noImport":true,"dataFileName":"assets/scripts.js"}]}' }), /Static website/ ],
        [ makeExport({}, { "../evil.js": "x" }), /outside the archive/ ],
        [ makeExport({}, { "C:/evil.js": "x" }), /outside the archive/ ],
        [ makeZip({ "!!!meta.json": "{}" }, { flags: 1 }), /password-protected/ ],
        [ makeZip({ "!!!meta.json": "x".repeat(5000) }, { declaredSize: 10 }), /damaged/ ],
        [ makeZip({ a: "x" }, { declaredSize: 200 * 1024 * 1024 }), /more than 100 MB/ ]
    ];
    for (const [ zip, message ] of cases) {
        assert.throws(() => inspectPackage(zip), message);
    }
});

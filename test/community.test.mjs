import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { COMMUNITY_APPS, COMMUNITY_LINKS } from "../community/apps.mjs";
import { inspectPackage } from "../lib/app-package.mjs";
import { Catalog } from "../lib/catalog.mjs";

test("every community app credits its author, links to the original and names its license", () => {
    const catalog = new Catalog(".");
    for (const { id, repo, commit, license } of COMMUNITY_APPS) {
        const app = catalog.get(id);
        const source = `https://github.com/${repo}`;
        assert.ok(app, id);
        assert.equal(app.author, repo.split("/")[0], id);
        assert.equal(app.commit, commit, id);
        assert.ok(app.description.includes(`Made by ${app.author}. Original: ${source}\nLicense: ${license}.`), id);
        assert.equal(app.scripts, inspectPackage(readFileSync(`apps/${id}/app.zip`)).scripts, id);
        assert.ok(!COMMUNITY_LINKS.some((link) => link.repo === repo), id);
    }
});

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

import { Catalog } from "../lib/catalog.mjs";

const repository = process.env.GITHUB_REPOSITORY ?? "magazinebrute/triliumplus-library";
const catalog = new Catalog(".");
const index = catalog.toIndex(repository);

rmSync("_site", { recursive: true, force: true });
cpSync("site", "_site", { recursive: true });
for (const app of index.apps) {
    mkdirSync(`_site/apps/${app.id}`, { recursive: true });
    cpSync(`apps/${app.id}/app.zip`, `_site/${app.file}`);
}
writeFileSync("_site/index.json", JSON.stringify(index));
console.log(`Built the site with ${index.apps.length} apps.`);

import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const APP_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The published apps: one folder each, with `app.json` and `app.zip`. */
export class Catalog {
    constructor(root) {
        this.folder = join(root, "apps");
    }

    list() {
        return readdirSync(this.folder, { withFileTypes: true })
            .filter((entry) => entry.isDirectory() && APP_ID.test(entry.name))
            .map((entry) => this.get(entry.name))
            .filter((app) => app !== null)
            .sort((a, b) => a.name.localeCompare(b.name, "en"));
    }

    get(id) {
        try {
            const app = JSON.parse(readFileSync(this.#path(id, "app.json"), "utf8"));
            return { ...app, id, size: statSync(this.#path(id, "app.zip")).size };
        } catch (e) {
            if (e.code === "ENOENT") {
                return null;
            }
            throw e;
        }
    }

    findByIssue(issue) {
        return this.list().find((app) => app.issue === issue) ?? null;
    }

    save(id, app, zip) {
        mkdirSync(this.#path(id), { recursive: true });
        writeFileSync(this.#path(id, "app.json"), `${JSON.stringify(app, null, 4)}\n`);
        writeFileSync(this.#path(id, "app.zip"), zip);
    }

    remove(id) {
        rmSync(this.#path(id), { recursive: true, force: true });
    }

    /** The `index.json` that the website and TriliumPlus read. */
    toIndex(repository) {
        return {
            version: 1,
            repository,
            apps: this.list().map(({ authorId: _, ...app }) => ({ ...app, file: `apps/${app.id}/app.zip` }))
        };
    }

    #path(id, ...rest) {
        if (!APP_ID.test(id)) {
            throw new Error("Invalid app id");
        }
        return join(this.folder, id, ...rest);
    }
}

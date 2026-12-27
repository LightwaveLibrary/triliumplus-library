import { appendFileSync, readFileSync } from "node:fs";

import { Catalog } from "../lib/catalog.mjs";
import { handleSubmission } from "../lib/submission.mjs";
import { ZipError } from "../lib/zip.mjs";

const MAX_ZIP_BYTES = 25 * 1024 * 1024;
const { GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_EVENT_PATH, GITHUB_OUTPUT } = process.env;

const event = JSON.parse(readFileSync(GITHUB_EVENT_PATH, "utf8"));
const issuePath = `issues/${event.issue.number}`;

const changed = await handleSubmission({
    event,
    config: JSON.parse(readFileSync("library.config.json", "utf8")),
    catalog: new Catalog("."),
    today: new Date().toISOString().slice(0, 10),
    github: {
        download,
        comment: (body) => api("POST", `${issuePath}/comments`, { body }),
        lastCheck,
        addLabel: (name) => api("POST", `${issuePath}/labels`, { labels: [ name ] }),
        removeLabel: (name) => api("DELETE", `${issuePath}/labels/${encodeURIComponent(name)}`, undefined, [ 404 ]),
        close: () => api("PATCH", issuePath, { state: "closed" })
    }
});
appendFileSync(GITHUB_OUTPUT, `changed=${changed}\n`);

async function api(method, path, body, accepted = []) {
    const response = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}/${path}`, {
        method,
        headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: "application/vnd.github+json" },
        body: body && JSON.stringify(body)
    });
    if (!response.ok && !accepted.includes(response.status)) {
        throw new Error(`${method} ${path} answered ${response.status}`);
    }
    return response.ok && response.status !== 204 ? response.json() : null;
}

/** The newest report this workflow left on the issue. Comments of other people are ignored. */
async function lastCheck() {
    let newest = null;
    for (let page = 1; ; page++) {
        const comments = await api("GET", `${issuePath}/comments?per_page=100&page=${page}`);
        for (const comment of comments) {
            if (comment.user?.login === "github-actions[bot]" && comment.body.includes("<!-- checked:")) {
                newest = comment.body;
            }
        }
        if (comments.length < 100) {
            return newest;
        }
    }
}

async function download(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new ZipError("The zip file can't be downloaded from GitHub. Attach it again.");
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
        size += chunk.length;
        if (size > MAX_ZIP_BYTES) {
            throw new ZipError("The zip is larger than 25 MB.");
        }
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
}

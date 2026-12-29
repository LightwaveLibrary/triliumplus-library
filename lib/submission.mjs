import { createHash } from "node:crypto";

import { inspectPackage } from "./app-package.mjs";
import { parseSubmission } from "./form.mjs";
import { ZipError } from "./zip.mjs";

export const LABELS = {
    submission: "app-submission",
    waiting: "waiting-for-review",
    problem: "needs-changes",
    approved: "approved",
    published: "published",
    removed: "removed"
};

const FINGERPRINT = /<!-- checked:([0-9a-f]{64}) -->/;

/**
 * Handles one event of a submission issue.
 *
 * - `opened`, `edited`, `reopened`: check the form and the zip. Publish at once, or wait for the
 *   `approved` label, as `config.publish` says.
 * - `labeled` with `approved`: publish exactly what was checked.
 * - `labeled` with `removed`: take the app out of the library.
 *
 * `github` gives `download(url)`, `comment(text)`, `lastCheck()`, `addLabel(name)`,
 * `removeLabel(name)` and `close()`. Returns whether the catalog changed.
 */
export async function handleSubmission({ event, config, catalog, github, today }) {
    const { action, issue, label } = event;
    if (!issue.labels.some((l) => l.name === LABELS.submission)) {
        return false;
    }

    if (action === "labeled" && label?.name === LABELS.removed) {
        return remove({ issue, catalog, github });
    }
    const approving = action === "labeled" && label?.name === LABELS.approved;
    const sending = [ "opened", "edited", "reopened" ].includes(action) && issue.state === "open";
    if (!approving && !sending) {
        return false;
    }

    if (sending) {
        // An approval covers what the reviewer saw, so a change needs a new one.
        await github.removeLabel(LABELS.approved);
    }

    const { submission, problems, zip, contents } = await check(issue, catalog, github);
    if (problems.length) {
        await github.removeLabel(LABELS.approved);
        await github.removeLabel(LABELS.waiting);
        await github.addLabel(LABELS.problem);
        await github.comment([
            "This app can't be added yet:", "",
            ...problems.map((problem) => `- ${problem}`), "",
            "Edit the form above to fix this. It's checked again each time you save it."
        ].join("\n"));
        return false;
    }

    const fingerprint = createHash("sha256").update(JSON.stringify(submission)).update(zip).digest("hex");
    if (approving && (await github.lastCheck())?.match(FINGERPRINT)?.[1] !== fingerprint) {
        await github.removeLabel(LABELS.approved);
        await github.comment(`${report(contents, submission)}\n\nThe submission changed after it was last checked, so it wasn't published. Look at it again, then add the \`approved\` label.\n\n<!-- checked:${fingerprint} -->`);
        return false;
    }
    await github.removeLabel(LABELS.problem);

    if (!approving && config.publish !== "immediately") {
        await github.addLabel(LABELS.waiting);
        await github.comment(`${report(contents, submission)}\n\nThe checks passed. The app appears in the library once a maintainer approves it.\n\n<!-- checked:${fingerprint} -->`);
        return false;
    }

    const previous = catalog.get(submission.id);
    catalog.save(submission.id, {
        name: submission.name,
        description: submission.description,
        category: submission.category ?? previous?.category ?? "misc",
        contact: submission.contact,
        author: issue.user.login,
        authorId: issue.user.id,
        scripts: contents.scripts,
        icon: contents.icon,
        noteCount: contents.noteCount,
        reviewed: approving,
        published: previous?.published ?? today,
        updated: today,
        issue: issue.number
    }, zip);
    await github.removeLabel(LABELS.waiting);
    await github.addLabel(LABELS.published);
    await github.comment(`${report(contents, submission)}\n\n${previous ? "The new version is" : "The app is"} published and appears in the library in a few minutes. Thank you for sharing it!\n\n<!-- checked:${fingerprint} -->`);
    await github.close();
    return true;
}

async function check(issue, catalog, github) {
    const { submission, problems } = parseSubmission(issue.body);
    const existing = submission.id ? catalog.get(submission.id) : null;
    if (existing && existing.authorId !== issue.user.id) {
        problems.push("Someone else already published an app with this name. Choose another name.");
    }
    if (problems.length) {
        return { submission, problems };
    }

    try {
        const zip = await github.download(submission.fileUrl);
        return { submission, problems, zip, contents: inspectPackage(zip) };
    } catch (e) {
        if (!(e instanceof ZipError)) {
            throw e;
        }
        return { submission, problems: [ e.message ] };
    }
}

async function remove({ issue, catalog, github }) {
    const app = catalog.findByIssue(issue.number);
    if (!app) {
        return false;
    }
    catalog.remove(app.id);
    await github.removeLabel(LABELS.published);
    await github.comment("This app was removed from the library.");
    return true;
}

function report({ noteCount, scripts }, { saysScripts }) {
    const found = {
        none: "no scripts",
        frontend: "scripts that run in the browser",
        backend: "scripts that run on the server, which are off by default in TriliumPlus"
    }[scripts];
    const lines = [ `Found ${noteCount} ${noteCount === 1 ? "note" : "notes"} and ${found}.` ];
    if (scripts !== "none" && saysScripts.startsWith("No")) {
        lines.push("The form says the app doesn't need JavaScript, but the zip contains scripts, so the library lists it as using JavaScript.");
    }
    return lines.join(" ");
}

/**
 * Packs the extensions of `community/apps.mjs` into `apps/`:
 *
 *     node scripts/add-community-apps.mjs <folder with the clones> [app id...]
 *
 * The folder holds a clone of each repository, named `<owner>__<repo>`.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";

import { COMMUNITY_APPS } from "../community/apps.mjs";
import { inspectPackage } from "../lib/app-package.mjs";
import { Catalog } from "../lib/catalog.mjs";
import { makeZip } from "../lib/make-zip.mjs";

const [ clones, ...ids ] = process.argv.slice(2);
const catalog = new Catalog(".");
const today = new Date().toISOString().slice(0, 10);

for (const app of COMMUNITY_APPS.filter((app) => !ids.length || ids.includes(app.id))) {
    const folder = join(clones, app.repo.replace("/", "__"));
    const commit = execFileSync("git", [ "-C", folder, "rev-parse", "HEAD" ], { encoding: "utf8" }).trim();
    if (app.commit && app.commit !== commit) {
        throw new Error(`${app.id}: the clone is at ${commit}, but ${app.commit} was reviewed.`);
    }
    const existing = catalog.get(app.id);
    if (existing && !existing.source) {
        throw new Error(`${app.id}: somebody submitted an app with this name.`);
    }

    const zip = app.zip ? readFileSync(join(folder, app.zip)) : pack(app, folder, commit);
    const contents = inspectPackage(zip);
    const author = app.repo.split("/")[0];
    const source = `https://github.com/${app.repo}`;
    const hasCode = app.notes?.some(function check(note) { return note.mime?.includes("javascript") || note.children?.some(check); });
    // TriliumPlus turns off fonts and icon packs in a safe import, which it uses for every app listed without scripts.
    const fontsOnly = contents.scripts === "frontend" && !hasCode
        ? "\n\nThis app contains no scripts. It is listed as using JavaScript only because its fonts need a full import." : "";
    catalog.save(app.id, {
        name: app.name,
        description: `${app.description}\n\n${app.steps}${fontsOnly}\n\nMade by ${author}. Original: ${source}\nLicense: ${app.license}.`,
        category: app.category,
        contact: null,
        author,
        authorId: app.authorId,
        source,
        commit,
        license: app.license,
        scripts: contents.scripts,
        icon: contents.icon,
        noteCount: contents.noteCount,
        reviewed: true,
        published: existing?.published ?? today,
        updated: today,
        issue: null
    }, zip);
    console.log(`${app.id}: ${contents.noteCount} notes, scripts: ${contents.scripts}, ${Math.round(zip.length / 1024)} KB`);
}

/** Puts the files below one note that credits the author. The license goes along as a note of its own. */
function pack(app, folder, commit) {
    const files = {};
    const license = readdirSync(folder).find((name) => /^(licen[sc]e|copying)/i.test(name));
    if (!license || !existsSync(join(folder, license))) {
        throw new Error(`${app.id}: the repository has no license file.`);
    }

    const [ owner ] = app.repo.split("/");
    const source = `https://github.com/${app.repo}`;
    const dataFileName = `${app.name}.html`;
    files[dataFileName] = [
        `<p>${escapeHtml(app.description).replaceAll("\n\n", "</p><p>")}</p>`,
        `<p>${escapeHtml(app.steps)}</p>`,
        `<p><strong>Made by ${owner}.</strong> Original: <a href="${source}">${source}</a></p>`,
        `<p>License: ${escapeHtml(app.license)}. The full text is in the License note below. The TriliumPlus App Library packed the files of <a href="${source}/tree/${commit}">this version</a> without changing them.</p>`
    ].join("\n");

    const root = {
        noteId: idOf(app.id), title: app.name, type: "text", mime: "text/html", format: "html",
        attributes: labels({ iconClass: app.icon }), dataFileName, dirFileName: app.name
    };
    const entries = [ ...app.notes, { path: license, title: "License", mime: "text/plain" } ];
    root.children = entries.map((entry) => add(entry, root, app.name));
    files["!!!meta.json"] = JSON.stringify({ formatVersion: 2, appVersion: "0.109.0", files: [ finish(root, [], 0) ] }, null, "\t");
    return makeZip({ "!!!meta.json": files["!!!meta.json"], ...files });

    function add(entry, parent, dir) {
        const title = entry.title ?? basename(entry.path);
        const extension = extname(entry.path) || ".txt";
        const name = title.endsWith(extension) ? title : `${title}${extension}`;
        const note = {
            noteId: idOf(`${parent.noteId}/${title}`), title, type: entry.type ?? "code", mime: entry.mime,
            attributes: labels({ ...entry.labels, ...(entry.type === "file" && { originalFileName: basename(entry.path) }) }),
            dataFileName: name.replaceAll("/", "-")
        };
        files[`${dir}/${note.dataFileName}`] = readFileSync(join(folder, entry.path));
        if (entry.children?.length) {
            note.dirFileName = `${title.replaceAll("/", "-")} files`;
            note.children = entry.children.map((child) => add(child, note, `${dir}/${note.dirFileName}`));
        }
        return note;
    }
}

function finish({ children, ...note }, path, position) {
    const notePath = [ ...path, note.noteId ];
    return {
        isClone: false, ...note, notePath, notePosition: (position + 1) * 10, prefix: null, isExpanded: false, attachments: [],
        ...(children && { children: children.map((child, i) => finish(child, notePath, i)) })
    };
}

function labels(values) {
    return Object.entries(values).map(([ name, value ], i) => ({
        type: "label", name, value, isInheritable: false, position: (i + 1) * 10
    }));
}

function idOf(text) {
    return createHash("sha256").update(text).digest("base64").replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
}

function escapeHtml(text) {
    return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

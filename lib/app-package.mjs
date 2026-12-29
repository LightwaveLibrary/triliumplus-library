import { openZip, ZipError } from "./zip.mjs";

/** Attributes that run code on the server, from `builtin_attributes.ts` in TriliumPlus. */
const BACKEND_ATTRIBUTES = new Set([
    "customRequestHandler", "notificationChannel", "searchScript",
    "runOnNoteCreation", "runOnNoteTitleChange", "runOnNoteChange", "runOnNoteContentChange",
    "runOnNoteDeletion", "runOnBranchCreation", "runOnBranchChange", "runOnBranchDeletion",
    "runOnChildNoteCreation", "runOnAttributeCreation", "runOnAttributeChange"
]);

/** Attributes that "Safe import" turns off, so an app that has one needs a full import. */
const ACTIVE_ATTRIBUTES = new Set([
    "run", "widget", "renderNote", "script", "scriptInLauncherContent", "configWidget",
    "titleTemplate", "template:titleTemplate", "webViewSrc", "iconPack", "docName", "docUrl",
    "customResourceProvider", "shareRaw", "shareJs", "shareHtml", "shareTemplate"
]);

const BACKEND_RUN_VALUES = new Set([ "backendStartup", "hourly", "daily" ]);
const BACKEND_CALL = /\brun(Async)?OnBackend/;

/**
 * Checks that a zip is a TriliumPlus export and reports what it contains.
 * Nothing in the archive is ever run.
 */
export function inspectPackage(buffer) {
    const zip = openZip(buffer);
    const metaFile = zip.read("!!!meta.json");
    if (!metaFile) {
        throw new ZipError("The zip isn't a TriliumPlus export: it has no `!!!meta.json` at the top. "
            + "In TriliumPlus, right-click the app's main note, choose **Export**, then **Text as HTML** under **This note & subnotes**.");
    }

    let meta;
    try {
        meta = JSON.parse(metaFile.toString("utf8"));
    } catch {
        throw new ZipError("The `!!!meta.json` file in the zip can't be read.");
    }
    if (!Array.isArray(meta?.files)) {
        throw new ZipError("The `!!!meta.json` file in the zip doesn't list any notes.");
    }

    if (meta.files.some((file) => file?.noImport && String(file.dataFileName).startsWith("assets/"))) {
        throw new ZipError("The zip is a **Static website** export, which turns the app into web pages that no longer work after an import. "
            + "Export the app's main note again and choose **Text as HTML** instead.");
    }

    const result = { noteCount: 0, scripts: "none", icon: null };
    const root = meta.files.find((file) => file && !file.noImport);
    for (const { note, folder } of walk(meta.files, "")) {
        result.noteCount++;
        result.scripts = strongest(result.scripts, scriptsOf(note, folder, zip));
    }
    if (!root || result.noteCount === 0) {
        throw new ZipError("The zip doesn't contain any notes.");
    }

    const icon = attributesOf(root).find((a) => a.type === "label" && a.name === "iconClass")?.value;
    if (typeof icon === "string" && /^bx bx[sl]?-[a-z0-9-]{1,40}$/.test(icon)) {
        result.icon = icon;
    }
    return result;
}

function* walk(files, folder) {
    for (const note of files) {
        if (!note || typeof note !== "object" || note.noImport) {
            continue;
        }
        yield { note, folder };
        if (Array.isArray(note.children)) {
            yield* walk(note.children, `${folder}${note.dirFileName ?? ""}/`);
        }
    }
}

function scriptsOf(note, folder, zip) {
    let scripts = "none";
    for (const { name, value } of attributesOf(note)) {
        if (BACKEND_ATTRIBUTES.has(name) || (name === "run" && BACKEND_RUN_VALUES.has(value))) {
            return "backend";
        }
        if (ACTIVE_ATTRIBUTES.has(name)) {
            scripts = "frontend";
        }
    }

    const mime = String(note.mime ?? "");
    if (mime.includes("env=backend")) {
        return "backend";
    }
    if (mime.includes("env=frontend") || mime === "text/jsx") {
        scripts = "frontend";
        const source = note.dataFileName ? zip.read(folder + note.dataFileName) : null;
        if (source && BACKEND_CALL.test(source.toString("utf8"))) {
            return "backend";
        }
    }
    return scripts;
}

function attributesOf(note) {
    return Array.isArray(note.attributes) ? note.attributes.filter((a) => a && typeof a === "object") : [];
}

function strongest(a, b) {
    const order = [ "none", "frontend", "backend" ];
    return order.indexOf(a) >= order.indexOf(b) ? a : b;
}

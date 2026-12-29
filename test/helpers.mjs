import { makeZip } from "../lib/make-zip.mjs";

export { makeZip };

/** A TriliumPlus export with one note, changed by `note`. */
export function makeExport(note = {}, files = {}) {
    return makeZip({
        "!!!meta.json": JSON.stringify({ formatVersion: 2, files: [ { title: "App", type: "text", attributes: [], ...note } ] }),
        ...files
    });
}

export function makeForm({
    name = "Peptide Calculator", description = "Works out how much liquid to draw.",
    category = "Utilities", scripts = "Yes", contact = "_No response_",
    file = "[app.zip](https://github.com/user-attachments/files/123/app.zip)"
} = {}) {
    return [
        "### Name of Application", name, "### Describe Application", description,
        ...(category ? [ "### Category", category ] : []),
        "### Does this application require JavaScript to be enabled on TriliumPlus?", scripts,
        "### Contact email for questions or comments", contact,
        "### Application zip file", file,
        "### Before you share", "- [x] I made this application"
    ].join("\n\n");
}

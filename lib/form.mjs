import { CATEGORIES } from "./categories.mjs";

/** The labels of the form in `.github/ISSUE_TEMPLATE/submit-app.yml`. Keep both in step. */
const FIELDS = {
    name: "Name of Application",
    description: "Describe Application",
    category: "Category",
    scripts: "Does this application require JavaScript to be enabled on TriliumPlus?",
    contact: "Contact email for questions or comments",
    file: "Application zip file"
};

/** Where GitHub keeps the files people attach to an issue. Nothing else is ever downloaded. */
const ATTACHMENT = /https:\/\/github\.com\/user-attachments\/files\/\d+\/[A-Za-z0-9._%-]+\.zip(?=[)\s"]|$)/gi;
const HIDDEN_CHARACTERS = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

/** Reads a submitted form. Returns the values and the problems to report to the sender. */
export function parseSubmission(body) {
    const values = readFields(String(body ?? "").replace(/\r\n/g, "\n"));
    const problems = [];

    const name = clean(values.name).replace(/\s+/g, " ");
    const id = slugify(name);
    if (!name || name.length > 60) {
        problems.push("The name must have 1 to 60 characters.");
    } else if (!id) {
        problems.push("The name needs at least one letter from A to Z or a number.");
    }

    const description = clean(values.description);
    if (description.length < 20 || description.length > 1500) {
        problems.push("The description must have 20 to 1500 characters.");
    }

    // A form sent before the library had categories has none.
    const label = clean(values.category);
    const category = Object.keys(CATEGORIES).find((key) => CATEGORIES[key] === label) ?? null;
    if (label && !category) {
        problems.push("Choose one of the categories in the list.");
    }

    const contact = clean(values.contact) || null;
    if (contact && !/^[^\s@<>"'()?&]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(contact)) {
        problems.push("The contact email isn't a valid address. You can also leave it empty.");
    }

    const files = [ ...new Set(values.file?.match(ATTACHMENT) ?? []) ];
    if (files.length !== 1) {
        problems.push(files.length ? "Attach only one zip file." : "The zip file is missing.");
    }

    return {
        submission: { id, name, description, category, contact, saysScripts: clean(values.scripts), fileUrl: files[0] },
        problems
    };
}

export function slugify(name) {
    return name.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
}

function readFields(body) {
    const byLabel = new Map(Object.entries(FIELDS).map(([ key, label ]) => [ label, key ]));
    const values = {};
    let current = null;
    for (const line of body.split("\n")) {
        const key = line.startsWith("### ") ? byLabel.get(line.slice(4).trim()) : undefined;
        if (key && !(key in values)) {
            current = key;
            values[key] = "";
        } else if (current) {
            values[current] += `${line}\n`;
        }
    }
    return values;
}

function clean(value) {
    const text = (value ?? "").replace(HIDDEN_CHARACTERS, "").trim();
    return text === "_No response_" ? "" : text;
}

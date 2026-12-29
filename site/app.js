const SCRIPT_LABELS = {
    none: "No JavaScript",
    frontend: "Uses JavaScript",
    backend: "Needs server scripts"
};
const RISKS = {
    none: "TriliumPlus did not make this app and does not guarantee it. It contains no scripts, but check what it adds to your notes.",
    frontend: "TriliumPlus did not make this app and does not guarantee it. Its scripts run with your access, so a harmful app could read, change or delete your notes. Back up your notes first.",
    backend: "TriliumPlus did not make this app and does not guarantee it. Its scripts run on the server, where a harmful app could reach every user's notes. Server scripts are off by default, and an administrator has to turn them on."
};

const $ = (id) => document.getElementById(id);
let apps = [];
let categories = [];
let category = "all";
let opened = null;

$("search").addEventListener("input", render);
$("no-scripts").addEventListener("change", render);
$("close").addEventListener("click", () => $("details").close());
$("accept").addEventListener("change", () => { $("download").disabled = !$("accept").checked; });
$("download").addEventListener("click", () => {
    const link = create("a");
    link.href = opened.file;
    link.download = `${opened.id}.zip`;
    link.click();
});

try {
    const response = await fetch("index.json", { cache: "no-cache" });
    if (!response.ok) {
        throw new Error(`index.json answered ${response.status}`);
    }
    const index = await response.json();
    apps = index.apps;
    categories = index.categories;
    const issues = `https://github.com/${index.repository}/issues/new?template=`;
    showLinks("submit", `${issues}submit-app.yml`);
    showLinks("report", `${issues}report-app.yml`);
    render();
    $("links").replaceChildren(...(index.links ?? []).map(linkItem));
    $("elsewhere").hidden = !index.links?.length;
} catch (e) {
    console.error(e);
    $("status").textContent = "The apps can't be loaded right now. Try again in a few minutes.";
}

function render() {
    const words = $("search").value.toLowerCase().split(/\s+/).filter(Boolean);
    const found = apps.filter((app) => {
        const text = `${app.name} ${app.description} ${app.author}`.toLowerCase();
        return words.every((word) => text.includes(word)) && !($("no-scripts").checked && app.scripts !== "none");
    });
    const inCategory = (id) => found.filter((app) => id === "all" || app.category === id);
    $("categories").hidden = false;
    $("categories").replaceChildren(...[ { id: "all", name: "All" }, ...categories ]
        .map(({ id, name }) => categoryButton(id, `${name} (${inCategory(id).length})`)));

    const shown = inCategory(category);
    $("status").textContent = shown.length ? `${shown.length} ${shown.length === 1 ? "app" : "apps"}` : "No apps match.";
    $("apps").replaceChildren(...categories
        .filter(({ id }) => (category === "all" || category === id) && inCategory(id).length)
        .map(({ id, name }) => section(name, inCategory(id))));
}

function categoryButton(id, text) {
    const button = create("button", "category", text);
    button.type = "button";
    button.setAttribute("aria-pressed", String(id === category));
    button.addEventListener("click", () => {
        category = id;
        render();
        $("categories").querySelector("[aria-pressed=true]").focus();
    });
    return button;
}

function section(name, found) {
    const element = create("section");
    const list = create("ul", "cards");
    list.append(...found.map(card));
    element.append(create("h2", "", name), list);
    return element;
}

function card(app) {
    const item = create("li");
    const button = create("button", "card");
    button.type = "button";
    button.append(
        create("span", "name", app.name),
        create("span", "summary", app.description),
        create("span", "meta", `by ${app.author}`),
        badges(app)
    );
    button.addEventListener("click", () => open(app));
    item.append(button);
    return item;
}

function badges(app) {
    const row = create("span", "badges");
    row.append(create("span", `badge ${app.scripts}`, SCRIPT_LABELS[app.scripts]));
    if (!app.reviewed) {
        row.append(create("span", "badge unreviewed", "Not reviewed"));
    }
    return row;
}

function open(app) {
    opened = app;
    $("details-name").textContent = app.name;
    $("details-meta").replaceChildren(
        `by ${app.author} · updated ${app.updated} · ${app.noteCount} ${app.noteCount === 1 ? "note" : "notes"} · ${formatSize(app.size)}`,
        badges(app)
    );
    $("details-description").replaceChildren(...withLinks(app.description));
    $("details-contact").replaceChildren();
    if (app.contact) {
        const mail = create("a", "", app.contact);
        mail.href = `mailto:${app.contact}`;
        $("details-contact").append("Questions or comments: ", mail);
    }
    $("details-risk").textContent = RISKS[app.scripts] + (app.reviewed ? "" : " Nobody has reviewed it yet.");
    $("accept").checked = false;
    $("download").disabled = true;
    $("details").showModal();
}

/** Splits a description so that its GitHub addresses become links. Other addresses stay text. */
function withLinks(text) {
    return text.split(/(https:\/\/github\.com\/[\w.-]+\/[\w.-]*\w)/).map((part, i) => i % 2 ? externalLink(part, part) : part);
}

function linkItem({ name, author, description, url }) {
    const item = create("li");
    item.append(externalLink(url, name), ` by ${author}. ${description}`);
    return item;
}

function externalLink(url, text) {
    const link = create("a", "", text);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
}

function formatSize(bytes) {
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function showLinks(name, href) {
    for (const link of document.querySelectorAll(`[data-link="${name}"]`)) {
        link.href = href;
        link.hidden = false;
    }
}

function create(tag, className = "", text = "") {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

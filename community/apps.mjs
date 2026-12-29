/**
 * Extensions that other people published on GitHub under a license that allows sharing them.
 * `scripts/add-community-apps.mjs` packs each one, unchanged, into `apps/`.
 *
 * `commit` is the version that was reviewed. Read the new code before changing it.
 */
const THEME_STEPS = "To use it, import it, open Options, then Appearance, choose the theme and reload the page. If TriliumPlus then offers its new theme, click Dismiss to keep this one.";

const theme = (path, title, name, base) => ({
    path, title, mime: "text/css",
    labels: { appTheme: name, ...(base && { appThemeBase: base }) }
});
const font = (path, provider, mime = "font/woff2") => ({ path, mime, type: "file", labels: { customResourceProvider: provider } });
const script = (path, title, children = []) => ({ path, title, mime: "application/javascript;env=frontend", children });
const widget = (path, title, children) => ({ ...script(path, title, children), labels: { widget: "" } });

export const COMMUNITY_APPS = [
    {
        id: "blue-theme", name: "Blue Theme", category: "themes", icon: "bx bx-palette",
        repo: "SiriusXT/trilium-theme-blue", commit: "93fa2ab9ad9b7ff3925d1bd8213c253569e51170",
        authorId: 37627919, license: "MIT",
        description: "A blue theme with a light and a dark version, more compact spacing and colored headings.",
        steps: THEME_STEPS,
        notes: [
            theme("blue-theme-light.css", "Blue Theme (light)", "blue-theme-light", "next-light"),
            theme("blue-theme-dark.css", "Blue Theme (dark)", "blue-theme-dark", "next-dark")
        ]
    },
    {
        id: "allure-theme", name: "Allure Theme", category: "themes", icon: "bx bx-palette",
        repo: "JadeVane/Allure", commit: "474b25a4f52530961b0e39222144524d0f5a0e5f",
        authorId: 34258753, license: "MPL-2.0",
        description: "A minimalist theme with a light and a dark version that puts the focus on your note.",
        steps: THEME_STEPS,
        notes: [
            { ...theme("Allure-clear.css", "Allure (light)", "Allure-clear"), children: [ font("fonts/Allure-Icons.woff2", "Allure-Icons.woff2") ] },
            theme("Allure-night.css", "Allure (dark)", "Allure-night")
        ]
    },
    {
        id: "lightpad-theme", name: "Lightpad Theme", category: "themes", icon: "bx bx-palette",
        repo: "ohmstance/trilium-lightpad-theme", commit: "9a3b7e5521594bb8539fffa3f0c2f9e20dde5774",
        authorId: 58171737, license: "MIT",
        description: "A light theme with more space between elements.",
        steps: THEME_STEPS,
        notes: [ { ...theme("Lightpad.css", "Lightpad", "lightpad"), children: [ font("Lightpad/asset/Inter.woff2", "themes/Lightpad/Inter.woff2") ] } ]
    },
    {
        id: "linen-theme", name: "Linen Theme", category: "themes", icon: "bx bx-palette",
        repo: "mondayrobot/trilium-linen-theme", commit: "b254f0a0979f8e992e00033ef775bfafd727f3ee",
        authorId: 14164959, license: "AGPL-3.0",
        description: "A minimal, airy light theme with a serif font for your notes.",
        steps: THEME_STEPS,
        notes: [ { ...theme("Linen.css", "Linen", "Linen"), children: [
            font("Fonts/CrimsonPro-Regular.woff2", "fonts/CrimsonPro-Regular.woff2"),
            font("Fonts/RobotoCondensed-Regular.woff2", "fonts/RobotoCondensed-Regular.woff2")
        ] } ]
    },
    {
        id: "obsidian-theme", name: "Obsidian Theme", category: "themes", icon: "bx bx-palette",
        repo: "greengeek/trilium-obsidian-theme", commit: "eee12c2c513a78dc65d98b962f40d56a19a91926",
        authorId: 47870136, license: "GPL-3.0",
        description: "A dark theme inspired by the look of Obsidian.",
        steps: THEME_STEPS,
        notes: [ theme("Obsidian.css", "Obsidian", "Obsidian") ]
    },
    {
        id: "vs-code-dark-theme", name: "VS Code Dark Theme", category: "themes", icon: "bx bx-palette",
        repo: "greengeek/trilium-vscode-dark-theme", commit: "2aa9da03b97e075412e21a8f40a8fc6ee87585bc",
        authorId: 47870136, license: "GPL-3.0",
        description: "A dark theme inspired by the default dark theme of Visual Studio Code.",
        steps: THEME_STEPS,
        notes: [ theme("vscode-dark.css", "VS Code Dark", "VSCode-Dark") ]
    },
    {
        id: "chameleon-theme", name: "Chameleon Theme", category: "themes", icon: "bx bx-palette",
        repo: "DavidFuchs/trilium-chameleon-theme", commit: "2d579d1db5b179398fb21f3acfcfeddcad35e220",
        authorId: 749615, license: "MIT",
        description: "A theme with a light and a dark version whose colors all follow one accent color that you can change.",
        steps: THEME_STEPS,
        notes: [
            { ...theme("chameleon-light.css", "Chameleon (light)", "chameleon-light"), children: [
                font("InconsolataNerdFontMono-Bold.woff2", "fonts/InconsolataNerdFontMono-Bold.woff2"),
                { path: "OFL", title: "Font license", mime: "text/plain" }
            ] },
            theme("chameleon-dark.css", "Chameleon (dark)", "chameleon-dark")
        ]
    },
    {
        id: "ferra-theme", name: "Ferra Theme", category: "themes", icon: "bx bx-palette",
        repo: "AmadeusGraves/trillium-next-ferra-theme", commit: "752950675565249da6e16d7f588ad467e39d74e4",
        authorId: 18572939, license: "Apache-2.0",
        description: "A warm dark theme in earthy browns, greens and rose, built on the Ferra color palette by Casper Storm.",
        steps: THEME_STEPS,
        notes: [ theme("ferrav2.css", "Ferra", "ferrav2", "next-dark") ]
    },
    {
        id: "color-theme-collection", name: "Color Theme Collection", category: "themes", icon: "bx bx-palette",
        repo: "lookiyam-94/trilium-themes", commit: "7e65938c919499cf3c6b65200d2b19e9b3c1f951",
        authorId: 250695888, license: "MIT",
        description: "18 color themes in one import. Dark: Black Sand, Catppuccin, Ethereal, Everforest, Gruvbox, Hackerman, Jade Horse, Kanagawa, Lumon, Miasma, Nord, Nothing and Tokyo Night. Light: Catppuccin Latte, Flexoki Light, Lupine, Rosé Pine and White.",
        steps: THEME_STEPS,
        notes: [
            [ "black-sand", "Black Sand" ], [ "catppuccin", "Catppuccin" ], [ "ethereal", "Ethereal" ],
            [ "everforest", "Everforest" ], [ "gruvbox", "Gruvbox" ], [ "hackerman", "Hackerman" ],
            [ "jade-horse", "Jade Horse" ], [ "kanagawa", "Kanagawa" ], [ "lumon", "Lumon" ],
            [ "miasma", "Miasma" ], [ "nord", "Nord" ], [ "nothing", "Nothing" ], [ "tokyo-night", "Tokyo Night" ],
            [ "catppuccin-latte", "Catppuccin Latte", "next-light" ], [ "flexoki-light", "Flexoki Light", "next-light" ],
            [ "lupine", "Lupine", "next-light" ], [ "rose-pine", "Rosé Pine", "next-light" ], [ "white", "White", "next-light" ]
        ].map(([ name, title, base = "next-dark" ]) => theme(`themes/${name}.css`, title, name, base))
    },
    {
        id: "font-awesome-icons", name: "Font Awesome Icons", category: "themes",
        repo: "hulmgulm/trilium-icons", commit: "80021cfa5fdbc3dff4b3e2aaa4898e9bdac9f8b5",
        authorId: 12165268, license: "WTFPL; the fonts by Fonticons are under the SIL Open Font License",
        description: "Adds the free Font Awesome icons and brand logos to the note icon picker.",
        steps: "Reload the page after importing it, then click the icon of a note to pick one.",
        zip: "Font-Awesome Icon Packs.zip"
    },
    {
        id: "material-design-icons", name: "Material Design Icons", category: "themes",
        repo: "hulmgulm/trilium-icons", commit: "80021cfa5fdbc3dff4b3e2aaa4898e9bdac9f8b5",
        authorId: 12165268, license: "WTFPL; the font by Google is under Apache-2.0",
        description: "Adds Google's Material Design icons to the note icon picker.",
        steps: "Reload the page after importing it, then click the icon of a note to pick one.",
        zip: "Material Design Icon Pack.zip"
    },
    {
        id: "emoji-icons", name: "Emoji Icons", category: "themes",
        repo: "hulmgulm/trilium-icons", commit: "80021cfa5fdbc3dff4b3e2aaa4898e9bdac9f8b5",
        authorId: 12165268, license: "WTFPL; the Noto Color Emoji font by Google is under the SIL Open Font License",
        description: "Lets you use color emoji as note icons.",
        steps: "Reload the page after importing it, then click the icon of a note to pick one.",
        zip: "Trilium Emoji Icon Pack.zip"
    },
    {
        id: "tomato-timer", name: "Tomato Timer", category: "utilities", icon: "bx bx-timer",
        repo: "Nriver/tomato-timer-widget", commit: "1728f5795f057dffcbb58d827217e4a271bca379",
        authorId: 6752679, license: "AGPL-3.0",
        description: "A Pomodoro timer under your notes: 25 minutes of work, then a 5 minute break, with a sound and a notification.",
        steps: "Reload the page after importing it. The countdown starts by itself. Change the times, sound and language in the config note.",
        notes: [ widget("tomato.js", "tomato", [
            script("tomato/config.js", "config"), script("tomato/translations.js", "translations"),
            font("tomato/tomatoAlarm.mp3", "sound/tomatoAlarm.mp3", "audio/mpeg"),
            font("tomato/tomatoButton.mp3", "sound/tomatoButton.mp3", "audio/mpeg")
        ]) ]
    },
    {
        id: "privacy-mode", name: "Privacy Mode", category: "utilities", icon: "bx bx-low-vision",
        repo: "Nriver/privacy-mode", commit: "ea349b2458f300ad3f8485dcc15f9a06f0ed3935",
        authorId: 6752679, license: "AGPL-3.0",
        description: "Blurs the note tree, titles and tabs with one click, or locks the screen behind a password when you step away.\n\nIt only hides what is on the screen. It doesn't encrypt your notes, so use protected notes for real secrets.",
        steps: "Reload the page after importing it, then use the eye and lock buttons in the title bar of a note.",
        notes: [ widget("privacy.js", "privacy.js", [
            script("1_privacy.js/config.js", "config"), script("1_privacy.js/translations.js", "translations")
        ]) ]
    },
    {
        id: "swap-enter", name: "Swap Enter", category: "utilities", icon: "bx bx-transfer",
        repo: "Nriver/swap-enter-widget", commit: "027a3373cfdc6ba6076b6761d4250cb989ae4c8d",
        authorId: 6752679, license: "AGPL-3.0",
        description: "Swaps Enter and Shift+Enter in text notes, so Enter starts a new line and Shift+Enter a new paragraph. Lists keep working as usual.",
        steps: "Reload the page after importing it.",
        notes: [ widget("Swap Enter.js", "Swap Enter") ]
    },
    {
        id: "dice-roller", name: "D&D Dice Roller", category: "misc", icon: "bx bx-dice-6",
        repo: "AzzyB/trilium-dnd-dice", commit: "0e38fb1aa6e1e588cc2880f0e0a9036ec9791091",
        authorId: 95762556, license: "GPL-3.0",
        description: "Rolls D4, D6, D8, D10, D12 and D20 dice in the right sidebar and adds up the total.",
        steps: "Reload the page after importing it, then open the right sidebar and click the puzzle piece.",
        notes: [ widget("dnd-dice-roller-widget.js", "D&D Dice Roller") ]
    }
];

/** Popular extensions that the website only links to, because they have no license that allows a copy or have to be built first. */
export const COMMUNITY_LINKS = [
    { name: "Draw.io", repo: "SiriusXT/trilium-drawio", description: "Edit draw.io diagrams inside your notes." },
    { name: "Melon Theme", repo: "raphwriter/trilium-theme-melon", description: "The fourth version of the Melon theme, with optional fonts." },
    { name: "Trilium Scripts", repo: "Trilium-Community/trilium-scripts", description: "A large collection of widgets, such as an agenda, a budget, an RSS reader and a workout log." },
    { name: "Catppuccin", repo: "SadAlexa/trilium-theme-catppuccin", description: "The Catppuccin pastel theme in all its flavors." },
    { name: "SingleFile", repo: "rauenzi/Trilium-SingleFile", description: "Import complete web pages saved with the SingleFile browser extension." },
    { name: "Breeze Theme", repo: "eliandoran/breeze-trilium", description: "A theme that matches the KDE Plasma desktop." },
    { name: "Stellar Dark Theme", repo: "Lolabird/stellar-dark-theme-trilium", description: "A high-contrast dark theme with scrolling tables and sticky headers." }
];

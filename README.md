# TriliumPlus App Library

Free applications for [TriliumPlus](https://github.com/LightwaveLibrary/triliumplus), shared by the people who made them.

- **Browse the apps:** https://lightwavelibrary.github.io/triliumplus-library/
- **Share an app:** [fill in the form](../../issues/new?template=submit-app.yml) and attach its zip. You need a free GitHub account.
- **Report an app:** [tell us what is wrong](../../issues/new?template=report-app.yml).

Apps are made by their authors, not by TriliumPlus. **Use them at your own risk:** an app that uses JavaScript runs with your access to your notes.

## Update your app

Send the form again with the same name, from the same GitHub account. The new zip replaces the old one.

## For maintainers

| To do this | Do this |
| --- | --- |
| Publish a waiting app | Read its scripts, then add the `approved` label to its issue |
| Take an app down | Add the `removed` label to its issue. For an app without an issue, delete its folder under `apps/` |
| Publish without waiting | Set `"publish": "immediately"` in `library.config.json`. Apps are then marked "Not reviewed" until you add `approved` |

Every submission is checked before it can be published: the zip has to be a TriliumPlus export, it can't be password-protected or unpack to more than 100 MB, and the library lists the scripts the check finds rather than what the form says. The check can't tell whether a script is harmful.

An approval publishes only what was checked. If the form or the zip changes in between, the app is checked again and needs a new approval.

### Extensions from other authors

`community/apps.mjs` lists extensions that other people published on GitHub under a license that allows sharing them. `node scripts/add-community-apps.mjs <folder with the clones>` packs the reviewed version of each one into `apps/`, unchanged, with the author, the license and a link to the original. Extensions without such a license are only linked, never copied. If an author asks for theirs to be removed, delete its folder and its entry.

### Categories

Every app is in one category: Themes (icon packs included), Utilities or Misc. The person who shares it picks the category in the form. To move an app, change `category` in its `app.json`, and in `community/apps.mjs` if it is listed there. The list is in `lib/categories.mjs`.

### How it works

`.github/workflows/submission.yml` handles the form and saves each app to `apps/<id>/`. `.github/workflows/pages.yml` builds the website and the `index.json` that TriliumPlus reads. Nothing in a submitted zip is ever run.

```bash
npm test           # run the tests, with Node.js 22.18 or later
npm run build      # build the website into _site/
```

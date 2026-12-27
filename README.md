# TriliumPlus App Library

Free applications for [TriliumPlus](https://github.com/magazinebrute/trilliumplus), shared by the people who made them.

- **Browse the apps:** https://magazinebrute.github.io/triliumplus-library/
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

### How it works

`.github/workflows/submission.yml` handles the form and saves each app to `apps/<id>/`. `.github/workflows/pages.yml` builds the website and the `index.json` that TriliumPlus reads. Nothing in a submitted zip is ever run.

```bash
npm test           # run the tests, with Node.js 22.18 or later
npm run build      # build the website into _site/
```

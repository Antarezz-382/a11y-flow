# 🚀 Publishing checklist

Everything below is a one-time setup. Total cash cost: **$5** (Chrome Web Store developer
registration, once per lifetime). npm, GitHub, GitHub Pages and Firefox AMO are free.

## 1. GitHub repo

```bash
cd a11y-mate
git remote add origin git@github.com:<you>/a11y-mate.git
git push -u origin main
```

Then replace every `Antarezz-382` / `Antarezz-382` placeholder in:
`README.md`, `docs/index.html`, `packages/cli/src/report/markdown.ts`, `.github/FUNDING.yml`.

- CI (`.github/workflows/ci.yml`) runs automatically on push.
- **GitHub Pages:** Settings → Pages → Deploy from branch → `main` / `docs`.
  Your site: `https://<you>.github.io/a11y-mate/`.

## 2. npm (CLI)

The name `a11y-mate` was **available** at the time of writing (checked against the registry).

```bash
npm login
cd packages/cli
pnpm build
npm publish --access public
```

Note: `@a11y-mate/core` is a workspace dependency bundled into `dist/index.js` at build time,
so the published CLI has no dependency on it. Verify with `npm pack --dry-run` first.

Test from anywhere: `npx a11y-mate scan ./src`.

## 3. Chrome Web Store (extension)

1. Register at https://chrome.google.com/webstore/devconsole ($5 one-time).
2. Zip the **contents** of `packages/extension/dist` (manifest.json at zip root).
3. Upload, fill the listing (screenshots of the popup help a lot), submit for review.
4. Edge: the same zip works on https://partner.microsoft.com/dashboard/microsoftedge (free).

## 4. Firefox (later)

MV3 code is largely compatible; submit the same dist to https://addons.mozilla.org
(free). Test `browser.*` vs `chrome.*` APIs first — Firefox supports both, but verify
the `scripting.executeScript` flow on `about:debugging`.

## 5. Sponsorship

1. Enroll in GitHub Sponsors: https://github.com/sponsors
2. Edit `.github/FUNDING.yml` with your real usernames.
3. The **Sponsor** button appears on the repo automatically.
4. Keep `SPONSOR.md` honest — it's the pitch that converts.

## 6. Launch promotion (day 7)

- Show, don't tell: post a 20-second screen recording of a contrast fix being copied.
- Communities: r/webdev, r/accessibility, dev.to, Hashnode, X/LinkedIn,
  Discord/Slack developer communities (including Indonesian ones — ID-webdev, Kawan Lama).
- Angle that works: *"Audit tools tell you what's broken. This one tells you what to type."*
- Pitch Mozilla MOSS / accessibility funds once you have a few hundred users.

## Version bumps

Update `version` in all three `packages/*/package.json` + `packages/extension/manifest.json`,
then tag: `git tag v0.2.0 && git push --tags`.

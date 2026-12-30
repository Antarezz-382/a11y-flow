# ♿ A11yFlow

**Accessibility audit that hands you the fix, not just the error.**

[![Zero Server Cost](https://img.shields.io/badge/Zero%20Server%20Cost-%240%2Fmonth-22c55e)](#-why-its-free-forever)
[![Privacy First](https://img.shields.io/badge/Privacy-100%25%20local-6366f1)](#-privacy)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![WCAG 2.2](https://img.shields.io/badge/WCAG-2.2%20AA-blue)](https://www.w3.org/TR/WCAG22/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

A11yFlow is a two-part developer tool:

1. **Browser extension** (Chrome / Edge / Firefox\*) — scans the page you're on with
   [axe-core](https://github.com/dequelabs/axe-core) and shows **ready-to-paste code fixes**:
   the exact passing hex color for a contrast failure, the exact `aria-label` to add, the exact
   `alt` attribute you're missing.
2. **Local CLI** — `npx a11y-flow scan ./src` audits your `.html`, `.jsx` and `.tsx` source files
   and writes a Markdown/JSON report. **No data ever leaves your machine.**

> Most audit tools tell you _what_ is broken. A11yFlow tells you _what to type instead_.
![A11yFlow live scan on its own docs page showing a WCAG violation and suggested fix](docs/assets/popup-demo.png)

---

## ⚡ Use it in 2 minutes

### CLI (zero install)

```bash
# Scan a project folder
npx a11y-flow scan ./src

# Shareable Markdown report
npx a11y-flow scan ./src --format md --output a11y-report.md

# Machine-readable JSON for CI
npx a11y-flow scan ./src --format json --output a11y-report.json

# Fail your pipeline on errors (add --strict to fail on warnings too)
npx a11y-flow scan ./src --strict

# See every built-in rule
npx a11y-flow rules
```

Example output:

```text
✖ error img-alt 5:3 — <img> is missing an alt attribute.
  before: <img src="hero.png">
  after:  <img src="hero.png" alt="Describe the image purpose">

⚠ warning inline-contrast 19:5 — Inline text contrast is 2.85:1, below 4.5:1.
  before: color: #999999; background-color: #ffffff; /* 2.85:1 — fails */
  after:  color: #767676; background-color: #ffffff; /* 4.54:1 */
```

### Browser extension (load unpacked)

```bash
git clone https://github.com/Antarezz-382/a11y-flow
cd a11y-flow
pnpm install && pnpm build
```

1. Open `chrome://extensions` (or `edge://extensions`)
2. Enable **Developer mode**
3. Click **Load unpacked** → select `packages/extension/dist`
4. Open any website, click the A11yFlow icon → get violations **with copy-paste fixes**

\* Firefox support is planned; the codebase is MV3 and Firefox-compatible in principle.

---

## 🧠 What it checks

### CLI (static source analysis — real parsers, not regex)

HTML is parsed with `parse5`; JSX/TSX with the TypeScript compiler AST.

| Rule                | Severity | WCAG                | Fix it generates                                                                         |
| ------------------- | -------- | ------------------- | ---------------------------------------------------------------------------------------- |
| `img-alt`           | error    | 1.1.1               | `alt="…"` insertion (respects decorative `alt=""`, `aria-hidden`, `role="presentation"`) |
| `button-name`       | error    | 4.1.2               | `aria-label="…"` for icon-only buttons                                                   |
| `link-name`         | error    | 2.4.4, 4.1.2        | `aria-label="…"` for icon-only links                                                     |
| `form-label`        | error    | 1.3.1, 3.3.2, 4.1.2 | label association (`for`/`htmlFor`, wrapping `<label>`, `aria-label`)                    |
| `html-lang`         | error    | 3.1.1               | `lang="…"` on `<html>`                                                                   |
| `inline-contrast`   | warning  | 1.4.3               | **computes the nearest passing hex color** (4.5:1 normal / 3:1 large text)               |
| `positive-tabindex` | warning  | 2.4.3               | `tabindex="0"` replacement                                                               |

### Extension (live DOM)

The full **axe-core** rule set (WCAG 2.0/2.1/2.2 A & AA + best practices), with A11yFlow's
fix layer on top: contrast math, attribute insertion, landmark suggestions, "Show on page"
highlighting, and one-click copy.

> ⚠️ Honest note: automated tools catch roughly **30–40% of accessibility issues**.
> A11yFlow accelerates the mechanical part — always also test with a keyboard and a screen reader.

---

## 🔒 Privacy

- The CLI reads local files and writes local reports. **It makes zero network requests.**
- The extension injects axe-core into the active tab **only when you click it**
  (`activeTab` + `scripting`, no host permissions, no background tracking).
- No analytics, no telemetry, no accounts, no cookies. Verify it yourself — the code is small.

## 💸 Why it's free forever

All processing happens in your browser's RAM or on your machine. There is **no server, no
database, no API bill**. Hosting this docs site costs $0 (GitHub Pages). That's the whole business
model: useful tooling that can't bankrupt its maintainer.

If A11yFlow saves you or your company time, please consider [sponsoring](SPONSOR.md) — it funds
new rules, Firefox support and maintenance. 💜

---

## 🗂 Repository layout

```
a11y-flow/
├── packages/
│   ├── core/        # Shared: WCAG contrast math, rule metadata, fix-snippet builders
│   ├── cli/         # npx a11y-flow — local scanner (parse5 + TypeScript AST)
│   └── extension/   # MV3 extension — React popup + axe-core + fix layer
├── examples/        # Demo files with intentional issues (and a fixed version)
├── docs/            # Static docs site (GitHub Pages) + sample report
└── scripts/         # Icon generator (dependency-free PNG encoder)
```

## 🛠 Development

Requires Node ≥ 20 and pnpm ≥ 10.

```bash
pnpm install
pnpm verify        # build all packages + typecheck + unit tests
pnpm demo          # scan examples/ → docs/sample-report.md
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add a rule (it's ~30 lines + a test).

## 🗺 Roadmap

- [ ] Firefox MV3 build & AMO listing
- [ ] Chrome Web Store listing
- [ ] CSS file contrast analysis (beyond inline styles)
- [ ] `--fix` mode: apply safe fixes (alt placeholders, lang, tabindex) directly
- [ ] Vue SFC support
- [ ] GitHub Action wrapper

## 📄 License

[MIT](LICENSE) — use it at work, fork it, ship it. Attribution appreciated, not required.

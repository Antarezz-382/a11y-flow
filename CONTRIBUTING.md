# Contributing to A11yMate

Thanks for helping make the web more accessible! ♿

## Setup

Requires **Node ≥ 20** and **pnpm ≥ 10**.

```bash
pnpm install
pnpm verify   # build + typecheck + tests — run this before opening a PR
pnpm demo     # scan examples/ and write docs/sample-report.md
```

## Repository map

| Package | What lives there |
| --- | --- |
| `packages/core` | Pure TypeScript: WCAG contrast math, rule metadata, fix-snippet builders, axe-result enrichment. No DOM, no Node APIs — shared by CLI and extension. |
| `packages/cli` | File discovery, HTML parser (parse5), JSX/TSX parser (TypeScript AST), rule checks, reporters. |
| `packages/extension` | MV3 manifest, React popup, axe-core injection, highlight/copy UX. |

## Adding a CLI rule (the 30-minute path)

1. **Metadata** — add an entry to `RULES` in `packages/core/src/rules.ts`
   (id, severity, impact, WCAG criteria, docs URL).
2. **Check** — add a case in `packages/cli/src/checks.ts`. Work on the unified
   `SourceElement` model so the rule applies to HTML *and* JSX/TSX automatically.
   Be conservative: skip elements with spread attributes, respect `aria-hidden`,
   decorative roles and dynamic (expression) attribute values.
3. **Fix** — every finding should ship a `FixSuggestion` (before/after snippet).
   That's the whole point of this project: solutions, not just problems.
4. **Test** — add cases to `packages/cli/test/html.test.ts` and `jsx.test.ts`,
   including at least one *negative* case (code that must NOT be flagged).

## Principles

- **Privacy is a feature.** No network calls from CLI or extension. Ever.
  PRs adding telemetry will be closed.
- **No false-positive noise.** When static analysis can't know (dynamic values,
  spread props), stay silent rather than guess.
- **Fixes must be correct.** A suggested color must verifiably pass the ratio it
  claims — the contrast engine rounds first, then measures.
- **Honesty about coverage.** Automated checks catch ~30–40% of WCAG issues.
  Don't market this as a compliance guarantee.

## Commit & PR style

- Conventional-ish commits: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
- One logical change per PR; include tests for behavior changes.
- `pnpm verify` must pass (CI runs the same on Node 20).

## Reporting bugs

Include: the file/snippet being scanned (or page URL for the extension),
expected vs actual finding, and `a11y-mate --version`.

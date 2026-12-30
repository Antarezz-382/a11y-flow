# A11yZone Accessibility Report

- **Target:** `examples`
- **Generated:** 2026-12-29T04:31:09.336Z
- **Files scanned:** 4
- **Findings:** 12 error(s), 4 warning(s)
- **Privacy:** generated 100% locally — no data left this machine.

## Summary by rule

| Rule                | Severity | WCAG                | Count |
| ------------------- | -------- | ------------------- | ----- |
| `button-name`       | error    | 4.1.2               | 3     |
| `form-label`        | error    | 1.3.1, 3.3.2, 4.1.2 | 3     |
| `html-lang`         | error    | 3.1.1               | 1     |
| `img-alt`           | error    | 1.1.1               | 4     |
| `inline-contrast`   | warning  | 1.4.3               | 3     |
| `link-name`         | error    | 2.4.4, 4.1.2        | 1     |
| `positive-tabindex` | warning  | 2.4.3               | 1     |

## Findings

### 📄 `examples/bad-page.html`

#### 🔴 `html-lang` — error (line 2, column 1)

<html> is missing a lang attribute. Screen readers need it to pick the right pronunciation.

WCAG 3.1.1 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/html-has-lang)

```html
<html></html>
```

**Suggested fix** — Set the page language, e.g. lang="en" or lang="id".

Before:

```html
<html></html>
```

After:

```html
<html lang="en"></html>
```

#### 🔴 `img-alt` — error (line 9, column 5)

<img> is missing an alt attribute. Describe the image, or use alt="" if it is purely decorative.

WCAG 1.1.1 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/image-alt)

```html
<img src="logo.png" />
```

**Suggested fix** — Add alt text that conveys the purpose of the image.

Before:

```html
<img src="logo.png" />
```

After:

```html
<img src="logo.png" alt="Describe the image purpose" />
```

#### 🔴 `link-name` — error (line 11, column 7)

Link has no discernible text. Add link text or an aria-label.

WCAG 2.4.4, 4.1.2 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/link-name)

```html
<a href="/pricing"></a>
```

**Suggested fix** — Tell screen-reader users where this link goes.

Before:

```html
<a href="/pricing"></a>
```

After:

```html
<a href="/pricing" aria-label="Describe the link destination"></a>
```

#### 🔴 `img-alt` — error (line 18, column 5)

<img> is missing an alt attribute. Describe the image, or use alt="" if it is purely decorative.

WCAG 1.1.1 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/image-alt)

```html
<img src="hero.jpg" />
```

**Suggested fix** — Add alt text that conveys the purpose of the image.

Before:

```html
<img src="hero.jpg" />
```

After:

```html
<img src="hero.jpg" alt="Describe the image purpose" />
```

#### 🟡 `inline-contrast` — warning (line 19, column 5)

Inline text contrast is 2.84:1, below the WCAG AA minimum of 4.5:1.

WCAG 1.4.3 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/color-contrast)

```html
<p style="color: #999999; background-color: #ffffff;">
  This gray-on-white text fails WCAG AA contrast.
</p>
```

**Suggested fix** — Replace the text color with #767676 (ratio 4.54:1 — passes WCAG AA (4.5:1)).

Before:

```css
color: #999999;
background-color: #ffffff; /* 2.84:1 — fails */
```

After:

```css
color: #767676;
background-color: #ffffff; /* 4.54:1 */
```

#### 🟡 `inline-contrast` — warning (line 22, column 5)

Inline text contrast is 2.32:1, below the WCAG AA minimum of 3:1.

WCAG 1.4.3 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/color-contrast)

```html
<p style="color: #aaaaaa; background-color: #ffffff; font-size: 26px;">
  Large text has a lower bar (3:1) but this still fails.
</p>
```

**Suggested fix** — Replace the text color with #949494 (ratio 3.03:1 — passes WCAG AA (3:1)).

Before:

```css
color: #aaaaaa;
background-color: #ffffff; /* 2.32:1 — fails */
```

After:

```css
color: #949494;
background-color: #ffffff; /* 3.03:1 */
```

#### 🔴 `form-label` — error (line 27, column 7)

<input> has no programmatic label. Use <label for>, a wrapping <label>, or aria-label. Placeholder is not a label.

WCAG 1.3.1, 3.3.2, 4.1.2 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/label)

```html
<input type="text" placeholder="Your name" />
```

**Suggested fix** — Prefer a visible <label for="...">; aria-label is the quick fix.

Before:

```html
<input type="text" placeholder="Your name" />
```

After:

```html
<input type="text" placeholder="Your name" aria-label="Describe this field" />
```

#### 🔴 `form-label` — error (line 28, column 7)

<input> has no programmatic label. Use <label for>, a wrapping <label>, or aria-label. Placeholder is not a label.

WCAG 1.3.1, 3.3.2, 4.1.2 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/label)

```html
<input type="email" placeholder="Email address" />
```

**Suggested fix** — Prefer a visible <label for="...">; aria-label is the quick fix.

Before:

```html
<input type="email" placeholder="Email address" />
```

After:

```html
<input
  type="email"
  placeholder="Email address"
  aria-label="Describe this field"
/>
```

#### 🔴 `button-name` — error (line 29, column 7)

<button> has no accessible name. Add visible text or an aria-label.

WCAG 4.1.2 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/button-name)

```html
<button></button>
```

**Suggested fix** — Name the button after the action it performs, e.g. "Close dialog".

Before:

```html
<button></button>
```

After:

```html
<button aria-label="Describe the action"></button>
```

#### 🟡 `positive-tabindex` — warning (line 32, column 5)

tabindex="3" breaks the natural focus order. Use tabindex="0" and reorder the DOM instead.

WCAG 2.4.3 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/tabindex)

```html
<div tabindex="3" class="card">
  <button><img src="cart.svg" /></button>
</div>
```

**Suggested fix** — Use tabindex="0" so focus follows DOM order.

Before:

```html
<div tabindex="3" class="card"></div>
```

After:

```html
<div tabindex="0" class="card"></div>
```

#### 🔴 `button-name` — error (line 33, column 7)

<button> has no accessible name. Add visible text or an aria-label.

WCAG 4.1.2 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/button-name)

```html
<button><img src="cart.svg" /></button>
```

**Suggested fix** — Name the button after the action it performs, e.g. "Close dialog".

Before:

```html
<button></button>
```

After:

```html
<button aria-label="Describe the action"></button>
```

#### 🔴 `img-alt` — error (line 33, column 15)

<img> is missing an alt attribute. Describe the image, or use alt="" if it is purely decorative.

WCAG 1.1.1 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/image-alt)

```html
<img src="cart.svg" />
```

**Suggested fix** — Add alt text that conveys the purpose of the image.

Before:

```html
<img src="cart.svg" />
```

After:

```html
<img src="cart.svg" alt="Describe the image purpose" />
```

### 📄 `examples/components/Card.tsx`

#### 🔴 `form-label` — error (line 17, column 9)

<input> has no programmatic label. Use <label for>, a wrapping <label>, or aria-label. Placeholder is not a label.

WCAG 1.3.1, 3.3.2, 4.1.2 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/label)

```html
<input type="email" placeholder="Email address" />
```

**Suggested fix** — Prefer a visible <label for="...">; aria-label is the quick fix.

Before:

```jsx
<input type="email" placeholder="Email address" />
```

After:

```jsx
<input
  type="email"
  placeholder="Email address"
  aria-label="Describe this field"
/>
```

### 📄 `examples/components/Hero.jsx`

#### 🔴 `img-alt` — error (line 4, column 7)

<img> is missing an alt attribute. Describe the image, or use alt="" if it is purely decorative.

WCAG 1.1.1 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/image-alt)

```html
<img src="/hero.jpg" />
```

**Suggested fix** — Add alt text that conveys the purpose of the image.

Before:

```jsx
<img src="/hero.jpg" />
```

After:

```jsx
<img src="/hero.jpg" alt="Describe the image purpose" />
```

#### 🟡 `inline-contrast` — warning (line 5, column 7)

Inline text contrast is 2.32:1, below the WCAG AA minimum of 4.5:1.

WCAG 1.4.3 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/color-contrast)

```html
<h1 style={{ color: '#aaaaaa', backgroundColor: '#ffffff' }}>
        Build something everyone can use
      </h1>
```

**Suggested fix** — Replace the text color with #767676 (ratio 4.54:1 — passes WCAG AA (4.5:1)).

Before:

```css
color: #aaaaaa;
background-color: #ffffff; /* 2.32:1 — fails */
```

After:

```css
color: #767676;
background-color: #ffffff; /* 4.54:1 */
```

#### 🔴 `button-name` — error (line 8, column 7)

<button> has no accessible name. Add visible text or an aria-label.

WCAG 4.1.2 · [Why this matters](https://dequeuniversity.com/rules/axe/4.10/button-name)

```html
<button className="icon-btn" onClick="{()" ="">
  console.log('play')}>
  <svg viewBox="0 0 24 24" aria-hidden="true" />
</button>
```

**Suggested fix** — Name the button after the action it performs, e.g. "Close dialog".

Before:

```jsx
<button className="icon-btn" onClick={() => console.log('play')}>
```

After:

```jsx
<button className="icon-btn" onClick={() => console.log('play')} aria-label="Describe the action">
```

---

Generated by [A11yZone](https://github.com/Antarezz-382/a11y-zone) — free, open-source, zero-server accessibility tooling.

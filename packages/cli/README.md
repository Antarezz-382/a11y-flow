# a11yzone

Scan local HTML/JSX/TSX for accessibility issues and get ready-to-paste fixes. 100% offline - no data ever leaves your machine.

## Usage

```bash
# List built-in accessibility rules
npx a11yzone@latest rules

# Scan files in your project
npx a11yzone@latest scan .
```

## Built-in Rules

- `img-alt` (WCAG 1.1.1)
- `button-name` (WCAG 4.1.2)
- `link-name` (WCAG 2.4.4, 4.1.2)
- `form-label` (WCAG 1.3.1, 3.3.2, 4.1.2)
- `html-lang` (WCAG 3.1.1)
- `inline-contrast` (WCAG 1.4.3)
- `positive-tabindex` (WCAG 2.4.3)

## License

MIT

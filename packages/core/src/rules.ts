import type { FixSuggestion, RuleMeta } from './types.js';
import {
  contrastRatio,
  formatHex,
  parseColor,
  roundRatio,
  suggestAccessibleColor,
} from './color.js';

export const RULES: Record<string, RuleMeta> = {
  'img-alt': {
    id: 'img-alt',
    title: 'Images need alternative text',
    severity: 'error',
    impact: 'critical',
    wcag: ['1.1.1'],
    description:
      'Every <img> needs an alt attribute. Use alt="" for purely decorative images so screen readers skip them.',
    docsUrl: 'https://dequeuniversity.com/rules/axe/4.10/image-alt',
  },
  'button-name': {
    id: 'button-name',
    title: 'Buttons need an accessible name',
    severity: 'error',
    impact: 'critical',
    wcag: ['4.1.2'],
    description:
      'Icon-only or empty buttons are invisible to screen readers. Add visible text or an aria-label.',
    docsUrl: 'https://dequeuniversity.com/rules/axe/4.10/button-name',
  },
  'link-name': {
    id: 'link-name',
    title: 'Links need discernible text',
    severity: 'error',
    impact: 'serious',
    wcag: ['2.4.4', '4.1.2'],
    description:
      'Links with only an icon or an empty label give screen-reader users no idea where they lead.',
    docsUrl: 'https://dequeuniversity.com/rules/axe/4.10/link-name',
  },
  'form-label': {
    id: 'form-label',
    title: 'Form fields need a label',
    severity: 'error',
    impact: 'critical',
    wcag: ['1.3.1', '3.3.2', '4.1.2'],
    description:
      'Inputs, selects and textareas need a programmatic label: <label for>, a wrapping <label>, or aria-label. Placeholder text is not a label.',
    docsUrl: 'https://dequeuniversity.com/rules/axe/4.10/label',
  },
  'html-lang': {
    id: 'html-lang',
    title: 'Page must declare its language',
    severity: 'error',
    impact: 'serious',
    wcag: ['3.1.1'],
    description:
      'Set <html lang="..."> so screen readers pronounce content with the right voice.',
    docsUrl: 'https://dequeuniversity.com/rules/axe/4.10/html-has-lang',
  },
  'inline-contrast': {
    id: 'inline-contrast',
    title: 'Text contrast below WCAG AA',
    severity: 'warning',
    impact: 'serious',
    wcag: ['1.4.3'],
    description:
      'Inline color/background-color pairs must reach 4.5:1 for normal text (3:1 for large text). A11yFlow computes the nearest passing color for you.',
    docsUrl: 'https://dequeuniversity.com/rules/axe/4.10/color-contrast',
  },
  'positive-tabindex': {
    id: 'positive-tabindex',
    title: 'Avoid positive tabindex',
    severity: 'warning',
    impact: 'moderate',
    wcag: ['2.4.3'],
    description:
      'tabindex values greater than 0 break the natural keyboard focus order. Use tabindex="0" or reorder the DOM.',
    docsUrl: 'https://dequeuniversity.com/rules/axe/4.10/tabindex',
  },
};

export function ruleMeta(id: string): RuleMeta | undefined {
  return RULES[id];
}

export function insertAttribute(
  openTag: string,
  name: string,
  value: string,
): string {
  const attribute = ` ${name}="${value}"`;
  if (/\/\s*>$/.test(openTag)) {
    return openTag.replace(/\s*\/\s*>$/, `${attribute} />`);
  }
  return openTag.replace(/>$/, `${attribute}>`);
}

export function buildAttributeFix(
  openTag: string,
  name: string,
  value: string,
  description: string,
  language: 'html' | 'jsx' = 'html',
): FixSuggestion {
  return {
    description,
    before: openTag,
    after: insertAttribute(openTag, name, value),
    language,
  };
}

export function buildContrastFix(
  colorValue: string,
  backgroundValue: string,
  threshold: number,
): FixSuggestion | null {
  const fg = parseColor(colorValue);
  const bg = parseColor(backgroundValue);
  if (!fg || !bg) return null;
  const before = contrastRatio(fg, bg);
  const suggestion = suggestAccessibleColor(fg, bg, threshold);
  if (!suggestion) return null;
  const note = suggestion.metTarget
    ? `ratio ${suggestion.ratio}:1 — passes WCAG AA (${threshold}:1)`
    : `ratio ${suggestion.ratio}:1 — best possible on this background; also change the background to fully reach ${threshold}:1`;
  return {
    description: `Replace the text color with ${suggestion.hex} (${note}).`,
    before: `color: ${formatHex(fg)}; background-color: ${formatHex(bg)}; /* ${roundRatio(before)}:1 — fails */`,
    after: `color: ${suggestion.hex}; background-color: ${formatHex(bg)}; /* ${suggestion.ratio}:1 */`,
    language: 'css',
  };
}

import type { FixSuggestion, Impact } from './types.js';
import { buildAttributeFix, buildContrastFix } from './rules.js';
import { parseColor, contrastRatio, roundRatio } from './color.js';

export interface AxeCheckLike {
  id: string;
  data?: Record<string, unknown> | null;
  message?: string;
}

export interface AxeNodeLike {
  html: string;
  target: Array<string | string[]>;
  failureSummary?: string;
  any: AxeCheckLike[];
  all: AxeCheckLike[];
  none: AxeCheckLike[];
}

export interface AxeViolationLike {
  id: string;
  impact?: Impact | null;
  description: string;
  help: string;
  helpUrl: string;
  tags: string[];
  nodes: AxeNodeLike[];
}

export interface EnrichedNode {
  html: string;
  selector: string | null;
  failureSummary?: string;
  fix: FixSuggestion | null;
}

export interface EnrichedViolation {
  id: string;
  impact: Impact;
  help: string;
  description: string;
  helpUrl: string;
  wcag: string[];
  nodes: EnrichedNode[];
}

export function wcagTags(tags: string[]): string[] {
  const out: string[] = [];
  for (const tag of tags) {
    const m = tag.match(/^wcag(\d)(\d)(\d+)$/);
    if (m) out.push(`${m[1]}.${m[2]}.${m[3]}`);
  }
  return out;
}

function firstCheckData(node: AxeNodeLike): Record<string, unknown> | null {
  for (const check of [...node.any, ...node.all, ...node.none]) {
    if (check.data && typeof check.data === 'object') return check.data;
  }
  return null;
}

function contrastFixFor(node: AxeNodeLike): FixSuggestion | null {
  const data = firstCheckData(node);
  if (!data) return null;
  const fgColor = typeof data.fgColor === 'string' ? data.fgColor : null;
  const bgColor = typeof data.bgColor === 'string' ? data.bgColor : null;
  if (!fgColor || !bgColor) return null;
  const expected =
    typeof data.expectedContrastRatio === 'number' ? data.expectedContrastRatio : 4.5;
  const fix = buildContrastFix(fgColor, bgColor, expected);
  if (fix) return fix;
  const fg = parseColor(fgColor);
  const bg = parseColor(bgColor);
  if (!fg || !bg) return null;
  return {
    description: `Current contrast is ${roundRatio(contrastRatio(fg, bg))}:1; WCAG requires ${expected}:1. Darken the text or lighten the background.`,
    before: `color: ${fgColor}; background-color: ${bgColor};`,
    after: `/* aim for at least ${expected}:1 */`,
    language: 'css',
  };
}

function attributeFixFor(
  node: AxeNodeLike,
  attribute: string,
  value: string,
  description: string,
): FixSuggestion {
  const openTagMatch = node.html.match(/^<[^>]*>/);
  const openTag = openTagMatch ? openTagMatch[0] : node.html;
  return buildAttributeFix(openTag, attribute, value, description);
}

function fixForViolation(violation: AxeViolationLike, node: AxeNodeLike): FixSuggestion | null {
  switch (violation.id) {
    case 'color-contrast':
    case 'color-contrast-enhanced':
      return contrastFixFor(node);
    case 'image-alt':
    case 'input-image-alt':
    case 'area-alt':
      return attributeFixFor(
        node,
        'alt',
        'Describe the image purpose',
        'Add alternative text that conveys the image purpose (use alt="" only if purely decorative).',
      );
    case 'button-name':
    case 'input-button-name':
      return attributeFixFor(
        node,
        'aria-label',
        'Describe the action',
        'Give the button an accessible name that describes what it does.',
      );
    case 'link-name':
      return attributeFixFor(
        node,
        'aria-label',
        'Describe the link destination',
        'Give the link discernible text or an aria-label describing its destination.',
      );
    case 'label':
    case 'select-name':
    case 'aria-input-field-name':
      return attributeFixFor(
        node,
        'aria-label',
        'Describe this field',
        'Associate a <label for="..."> with this field, or add an aria-label.',
      );
    case 'html-has-lang':
      return attributeFixFor(
        node,
        'lang',
        'en',
        'Declare the page language (e.g. lang="en" or lang="id") so screen readers use the right pronunciation.',
      );
    case 'document-title':
      return {
        description: 'Add a descriptive <title> inside <head>.',
        before: '<head>\n  <!-- no <title> -->\n</head>',
        after: '<head>\n  <title>Page topic — Site name</title>\n</head>',
        language: 'html',
      };
    case 'landmark-one-main':
      return {
        description: 'Wrap the primary page content in a <main> landmark.',
        before: '<body>\n  <div id="content">…</div>\n</body>',
        after: '<body>\n  <main id="content">…</main>\n</body>',
        language: 'html',
      };
    case 'tabindex': {
      const openTag = node.html.match(/^<[^>]*>/)?.[0] ?? node.html;
      return {
        description:
          'Replace the positive tabindex with tabindex="0" and rely on DOM order.',
        before: openTag,
        after: openTag.replace(/tabindex\s*=\s*["'][1-9]\d*["']/, 'tabindex="0"'),
        language: 'html',
      };
    }
    default:
      return null;
  }
}

export function enrichAxeViolation(violation: AxeViolationLike): EnrichedViolation {
  return {
    id: violation.id,
    impact: violation.impact ?? 'moderate',
    help: violation.help,
    description: violation.description,
    helpUrl: violation.helpUrl,
    wcag: wcagTags(violation.tags),
    nodes: violation.nodes.map((node) => ({
      html: node.html,
      selector: typeof node.target[0] === 'string' ? node.target[0] : null,
      failureSummary: node.failureSummary,
      fix: fixForViolation(violation, node),
    })),
  };
}

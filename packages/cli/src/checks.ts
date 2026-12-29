import {
  RULES,
  buildAttributeFix,
  buildContrastFix,
  contrastRatio,
  parseColor,
  requiredContrastThreshold,
  roundRatio,
} from '@a11y-flow/core';
import type { Finding, FixSuggestion } from '@a11y-flow/core';
import type { AttrValue, ParsedDocument, SourceElement } from './model.js';

function attr(el: SourceElement, name: string): AttrValue | undefined {
  return el.attrs.get(name);
}

function staticValue(el: SourceElement, name: string): string | undefined {
  const a = attr(el, name);
  if (!a || a.dynamic) return undefined;
  return a.value ?? '';
}

function isPresent(el: SourceElement, name: string): boolean {
  const a = attr(el, name);
  if (!a) return false;
  if (a.dynamic) return true;
  return (a.value ?? '').trim().length > 0 || a.value === null;
}

function isHidden(el: SourceElement): boolean {
  if (staticValue(el, 'aria-hidden') === 'true') return true;
  if (el.attrs.has('hidden')) return true;
  if (el.tag === 'input' && staticValue(el, 'type') === 'hidden') return true;
  return false;
}

function isDecorative(el: SourceElement): boolean {
  const role = staticValue(el, 'role');
  return role === 'presentation' || role === 'none';
}

function accessibleName(el: SourceElement): string {
  if (isPresent(el, 'aria-label')) return 'aria-label';
  if (isPresent(el, 'aria-labelledby')) return 'aria-labelledby';
  if (isPresent(el, 'title')) return 'title';
  const text = el.text.replace(/\s+/g, ' ').trim();
  if (text) return text;
  for (const child of el.children) {
    if (child.tag === 'img' && isPresent(child, 'alt')) return 'img alt';
  }
  return '';
}

function hasFormLabel(el: SourceElement, doc: ParsedDocument): boolean {
  if (isPresent(el, 'aria-label') || isPresent(el, 'aria-labelledby') || isPresent(el, 'title')) {
    return true;
  }
  for (let p = el.parent; p; p = p.parent) {
    if (p.tag === 'label') return true;
  }
  const id = staticValue(el, 'id');
  if (id) {
    for (const other of doc.elements) {
      if (other.tag !== 'label') continue;
      const forAttr = other.attrs.get('for') ?? other.attrs.get('htmlfor');
      if (forAttr && (forAttr.dynamic || forAttr.value === id)) return true;
    }
  }
  return false;
}

function truncate(text: string, max = 240): string {
  const clean = text.trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

function finding(
  ruleId: string,
  el: SourceElement,
  file: string,
  message: string,
  fix?: FixSuggestion,
  snippet?: string,
): Finding {
  const meta = RULES[ruleId];
  return {
    ruleId,
    severity: meta.severity,
    message,
    file,
    line: el.line,
    column: el.column,
    snippet: snippet ?? truncate(el.source),
    fix,
  };
}

const SKIP_INPUT_TYPES = new Set(['hidden', 'submit', 'reset', 'button']);

export function runChecks(doc: ParsedDocument): Finding[] {
  const findings: Finding[] = [];
  const language = doc.kind === 'jsx' ? 'jsx' : 'html';

  for (const el of doc.elements) {
    if (el.hasSpread) continue;

    switch (el.tag) {
      case 'img': {
        if (isHidden(el) || isDecorative(el)) break;
        if (!attr(el, 'alt')) {
          findings.push(
            finding(
              'img-alt',
              el,
              doc.file,
              '<img> is missing an alt attribute. Describe the image, or use alt="" if it is purely decorative.',
              buildAttributeFix(
                el.openTag,
                'alt',
                'Describe the image purpose',
                'Add alt text that conveys the purpose of the image.',
                language,
              ),
            ),
          );
        }
        break;
      }
      case 'button': {
        if (isHidden(el)) break;
        if (!accessibleName(el)) {
          findings.push(
            finding(
              'button-name',
              el,
              doc.file,
              '<button> has no accessible name. Add visible text or an aria-label.',
              buildAttributeFix(
                el.openTag,
                'aria-label',
                'Describe the action',
                'Name the button after the action it performs, e.g. "Close dialog".',
                language,
              ),
            ),
          );
        }
        break;
      }
      case 'a': {
        if (isHidden(el) || !attr(el, 'href')) break;
        if (!accessibleName(el)) {
          findings.push(
            finding(
              'link-name',
              el,
              doc.file,
              'Link has no discernible text. Add link text or an aria-label.',
              buildAttributeFix(
                el.openTag,
                'aria-label',
                'Describe the link destination',
                'Tell screen-reader users where this link goes.',
                language,
              ),
            ),
          );
        }
        break;
      }
      case 'input':
      case 'select':
      case 'textarea': {
        if (isHidden(el)) break;
        const type = staticValue(el, 'type') ?? 'text';
        if (el.tag === 'input' && SKIP_INPUT_TYPES.has(type)) break;
        if (el.tag === 'input' && type === 'image') {
          if (!attr(el, 'alt')) {
            findings.push(
              finding(
                'form-label',
                el,
                doc.file,
                '<input type="image"> needs an alt attribute describing the button.',
                buildAttributeFix(el.openTag, 'alt', 'Describe the action', 'Add alt text for the image button.', language),
              ),
            );
          }
          break;
        }
        if (!hasFormLabel(el, doc)) {
          findings.push(
            finding(
              'form-label',
              el,
              doc.file,
              `<${el.tag}> has no programmatic label. Use <label for>, a wrapping <label>, or aria-label. Placeholder is not a label.`,
              buildAttributeFix(
                el.openTag,
                'aria-label',
                'Describe this field',
                'Prefer a visible <label for="...">; aria-label is the quick fix.',
                language,
              ),
            ),
          );
        }
        break;
      }
      case 'html': {
        const lang = attr(el, 'lang');
        if (!lang || (!lang.dynamic && !(lang.value ?? '').trim())) {
          findings.push(
            finding(
              'html-lang',
              el,
              doc.file,
              '<html> is missing a lang attribute. Screen readers need it to pick the right pronunciation.',
              buildAttributeFix(el.openTag, 'lang', 'en', 'Set the page language, e.g. lang="en" or lang="id".', language),
              el.openTag,
            ),
          );
        }
        break;
      }
      default:
        break;
    }

    const color = el.styleProps.get('color');
    const background = el.styleProps.get('background-color');
    if (color && background) {
      const fg = parseColor(color);
      const bg = parseColor(background);
      if (fg && bg) {
        const threshold = requiredContrastThreshold(
          el.styleProps.get('font-size'),
          el.styleProps.get('font-weight'),
        );
        const ratio = contrastRatio(fg, bg);
        if (ratio < threshold) {
          const fix = buildContrastFix(color, background, threshold);
          findings.push(
            finding(
              'inline-contrast',
              el,
              doc.file,
              `Inline text contrast is ${roundRatio(ratio)}:1, below the WCAG AA minimum of ${threshold}:1.`,
              fix ?? undefined,
            ),
          );
        }
      }
    }

    const tabindex = staticValue(el, 'tabindex');
    if (tabindex !== undefined && /^\d+$/.test(tabindex.trim()) && Number(tabindex) > 0) {
      findings.push(
        finding(
          'positive-tabindex',
          el,
          doc.file,
          `tabindex="${tabindex}" breaks the natural focus order. Use tabindex="0" and reorder the DOM instead.`,
          {
            description: 'Use tabindex="0" so focus follows DOM order.',
            before: el.openTag,
            after: el.openTag.replace(/tabindex\s*=\s*["']\d+["']/i, 'tabindex="0"'),
            language,
          },
        ),
      );
    }
  }

  return findings;
}

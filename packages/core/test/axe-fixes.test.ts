import { describe, expect, it } from 'vitest';
import { enrichAxeViolation, wcagTags } from '../src/index.js';
import type { AxeViolationLike } from '../src/index.js';

function violation(overrides: Partial<AxeViolationLike>): AxeViolationLike {
  return {
    id: 'image-alt',
    impact: 'critical',
    description: 'Ensures <img> elements have alternate text',
    help: 'Images must have alternate text',
    helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/image-alt',
    tags: ['wcag2a', 'wcag111'],
    nodes: [
      {
        html: '<img src="hero.png">',
        target: ['#main > img'],
        failureSummary: 'Fix any of the following: Element does not have an alt attribute',
        any: [],
        all: [],
        none: [],
      },
    ],
    ...overrides,
  };
}

describe('wcagTags', () => {
  it('converts axe tags to criterion numbers', () => {
    expect(wcagTags(['wcag2aa', 'wcag143', 'best-practice'])).toEqual(['1.4.3']);
  });
});

describe('enrichAxeViolation', () => {
  it('adds an alt attribute for image-alt', () => {
    const enriched = enrichAxeViolation(violation({}));
    const node = enriched.nodes[0];
    expect(node.selector).toBe('#main > img');
    expect(node.fix).not.toBeNull();
    expect(node.fix!.after).toContain('alt="');
    expect(node.fix!.before).toBe('<img src="hero.png">');
    expect(enriched.wcag).toEqual(['1.1.1']);
  });

  it('computes a passing color for color-contrast using axe data', () => {
    const enriched = enrichAxeViolation(
      violation({
        id: 'color-contrast',
        impact: 'serious',
        tags: ['wcag2aa', 'wcag143'],
        nodes: [
          {
            html: '<p style="color:#999999;background:#ffffff">hi</p>',
            target: ['p'],
            any: [
              {
                id: 'color-contrast',
                data: {
                  fgColor: '#999999',
                  bgColor: '#ffffff',
                  contrastRatio: 2.85,
                  expectedContrastRatio: 4.5,
                },
              },
            ],
            all: [],
            none: [],
          },
        ],
      }),
    );
    const fix = enriched.nodes[0].fix;
    expect(fix).not.toBeNull();
    expect(fix!.language).toBe('css');
    expect(fix!.after).toMatch(/color: #[0-9a-f]{6}/);
    expect(fix!.description).toContain('passes WCAG AA');
  });

  it('adds aria-label for button-name', () => {
    const enriched = enrichAxeViolation(
      violation({
        id: 'button-name',
        nodes: [
          {
            html: '<button class="icon"><svg></svg></button>',
            target: ['button'],
            any: [],
            all: [],
            none: [],
          },
        ],
      }),
    );
    expect(enriched.nodes[0].fix!.after).toContain('aria-label="');
  });

  it('returns null fix for unmapped rules but keeps guidance', () => {
    const enriched = enrichAxeViolation(violation({ id: 'some-future-rule' }));
    expect(enriched.nodes[0].fix).toBeNull();
    expect(enriched.nodes[0].failureSummary).toBeTruthy();
    expect(enriched.helpUrl).toContain('dequeuniversity');
  });

  it('handles iframe targets without a simple selector', () => {
    const enriched = enrichAxeViolation(
      violation({
        nodes: [
          {
            html: '<img src="x.png">',
            target: [['#frame', 'img']],
            any: [],
            all: [],
            none: [],
          },
        ],
      }),
    );
    expect(enriched.nodes[0].selector).toBeNull();
  });
});

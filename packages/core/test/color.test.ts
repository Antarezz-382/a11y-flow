import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  formatHex,
  insertAttribute,
  parseColor,
  parseStyleDeclarations,
  relativeLuminance,
  requiredContrastThreshold,
  suggestAccessibleColor,
} from '../src/index.js';

describe('parseColor', () => {
  it('parses 3-digit hex', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255 });
  });

  it('parses 6-digit hex case-insensitively', () => {
    expect(parseColor('#4A5568')).toEqual({ r: 74, g: 85, b: 104 });
  });

  it('parses rgb() notation', () => {
    expect(parseColor('rgb(74, 85, 104)')).toEqual({ r: 74, g: 85, b: 104 });
    expect(parseColor('rgba(74, 85, 104, 1)')).toEqual({ r: 74, g: 85, b: 104 });
  });

  it('parses named colors', () => {
    expect(parseColor('white')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseColor('rebeccapurple')).toEqual({ r: 102, g: 51, b: 153 });
  });

  it('rejects unparseable and translucent colors', () => {
    expect(parseColor('not-a-color')).toBeNull();
    expect(parseColor('#12345')).toBeNull();
    expect(parseColor('rgba(0, 0, 0, 0.5)')).toBeNull();
    expect(parseColor('transparent')).toBeNull();
    expect(parseColor('#ffffff80')).toBeNull();
  });
});

describe('WCAG math', () => {
  it('computes luminance extremes', () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 5);
  });

  it('black on white is 21:1', () => {
    const black = parseColor('#000000')!;
    const white = parseColor('#ffffff')!;
    expect(contrastRatio(black, white)).toBeCloseTo(21, 4);
  });

  it('matches known borderline grays', () => {
    const white = parseColor('#ffffff')!;
    expect(contrastRatio(parseColor('#777777')!, white)).toBeCloseTo(4.48, 1);
    expect(contrastRatio(parseColor('#767676')!, white)).toBeCloseTo(4.54, 1);
  });
});

describe('suggestAccessibleColor', () => {
  const white = parseColor('#ffffff')!;

  it('returns null when already passing', () => {
    expect(suggestAccessibleColor(parseColor('#767676')!, white, 4.5)).toBeNull();
  });

  it('suggests a hex that verifiably reaches the target', () => {
    const fix = suggestAccessibleColor(parseColor('#999999')!, white, 4.5);
    expect(fix).not.toBeNull();
    expect(fix!.metTarget).toBe(true);
    expect(fix!.ratio).toBeGreaterThanOrEqual(4.5);
    const suggested = parseColor(fix!.hex)!;
    expect(contrastRatio(suggested, white)).toBeGreaterThanOrEqual(4.5);
    expect(formatHex(suggested)).toBe(fix!.hex);
  });

  it('keeps the suggestion close to the original color', () => {
    const fix = suggestAccessibleColor(parseColor('#999999')!, white, 4.5)!;
    const suggested = parseColor(fix.hex)!;
    expect(suggested.r).toBeGreaterThan(100);
    expect(suggested.r).toBeLessThan(153);
  });

  it('lightens text on dark backgrounds', () => {
    const dark = parseColor('#1a202c')!;
    const fix = suggestAccessibleColor(parseColor('#4a5568')!, dark, 4.5)!;
    expect(fix.metTarget).toBe(true);
    expect(contrastRatio(parseColor(fix.hex)!, dark)).toBeGreaterThanOrEqual(4.5);
  });

  it('reports when an AAA target is unreachable on a mid background', () => {
    const fix = suggestAccessibleColor(parseColor('#999999')!, parseColor('#777777')!, 7);
    expect(fix).not.toBeNull();
    expect(fix!.metTarget).toBe(false);
  });
});

describe('style helpers', () => {
  it('extracts declarations from a style attribute', () => {
    const decls = parseStyleDeclarations(
      'color: #999999; background-color: white; font-size: 14px; font-weight: bold;',
    );
    expect(decls.color).toBe('#999999');
    expect(decls.backgroundColor).toBe('white');
    expect(decls.fontSize).toBe('14px');
    expect(decls.fontWeight).toBe('bold');
  });

  it('applies large-text thresholds', () => {
    expect(requiredContrastThreshold()).toBe(4.5);
    expect(requiredContrastThreshold('24px')).toBe(3);
    expect(requiredContrastThreshold('18.66px', 'bold')).toBe(3);
    expect(requiredContrastThreshold('18px', '700')).toBe(4.5);
    expect(requiredContrastThreshold('16px', 'bold')).toBe(4.5);
  });
});

describe('insertAttribute', () => {
  it('inserts into a normal opening tag', () => {
    expect(insertAttribute('<img src="a.png">', 'alt', 'A cat')).toBe(
      '<img src="a.png" alt="A cat">',
    );
  });

  it('inserts before a self-closing slash', () => {
    expect(insertAttribute('<img src="a.png" />', 'alt', 'A cat')).toBe(
      '<img src="a.png" alt="A cat" />',
    );
  });
});

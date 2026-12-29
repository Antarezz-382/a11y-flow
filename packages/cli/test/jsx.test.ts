import { describe, expect, it } from 'vitest';
import { parseJsx } from '../src/parsers/jsx.js';
import { runChecks } from '../src/checks.js';

const TSX_FIXTURE = `interface Props { caption: string; }

export function Hero({ caption }: Props) {
  return (
    <section>
      <img src="hero.png" />
      <img src="ok.png" alt="A hero" />
      <img src="dyn.png" alt={caption} />
      <img src="bad.png" alt={undefined} />
      <button onClick={save}><svg /></button>
      <button aria-label="Save">💾</button>
      <input type="text" placeholder="Name" />
      <label htmlFor="e">Email</label><input id="e" type="email" />
      <p style={{ color: '#999999', backgroundColor: '#ffffff' }}>low</p>
      <div {...props} />
    </section>
  );
}
`;

const JSX_FIXTURE = `export default function Card() {
  return (
    <div>
      <a href="/pricing"><img src="icon.svg" /></a>
      {show && <img src="conditional.png" />}
      <textarea placeholder="Notes"></textarea>
    </div>
  );
}
`;

describe('TSX checks', () => {
  const doc = parseJsx(TSX_FIXTURE, 'Hero.tsx');
  const findings = runChecks(doc);
  const byRule = (rule: string) => findings.filter((f) => f.ruleId === rule);

  it('flags missing alt and alt={undefined}, but not dynamic alt', () => {
    const imgFindings = byRule('img-alt');
    expect(imgFindings).toHaveLength(2);
    expect(imgFindings.map((f) => f.line)).toEqual([6, 9]);
    expect(imgFindings[0].fix!.after).toContain('alt="Describe the image purpose"');
    expect(imgFindings[0].fix!.language).toBe('jsx');
  });

  it('flags the icon-only button without a name', () => {
    expect(byRule('button-name')).toHaveLength(1);
  });

  it('respects htmlFor label association', () => {
    const labelFindings = byRule('form-label');
    expect(labelFindings).toHaveLength(1);
    expect(labelFindings[0].line).toBe(12);
  });

  it('reads style object literals for contrast', () => {
    const contrast = byRule('inline-contrast');
    expect(contrast).toHaveLength(1);
    expect(contrast[0].fix!.after).toMatch(/color: #[0-9a-f]{6}/);
  });

  it('skips elements with spread attributes to avoid false positives', () => {
    expect(findings.some((f) => f.snippet.includes('{...props}'))).toBe(false);
  });
});

describe('JSX checks', () => {
  const doc = parseJsx(JSX_FIXTURE, 'Card.jsx');
  const findings = runChecks(doc);
  const byRule = (rule: string) => findings.filter((f) => f.ruleId === rule);

  it('flags icon-only links', () => {
    expect(byRule('link-name')).toHaveLength(1);
  });

  it('finds JSX inside conditional expressions', () => {
    expect(byRule('img-alt')).toHaveLength(2);
  });

  it('flags unlabeled textarea', () => {
    expect(byRule('form-label')).toHaveLength(1);
  });
});

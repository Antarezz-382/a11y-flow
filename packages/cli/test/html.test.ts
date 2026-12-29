import { describe, expect, it } from 'vitest';
import { parseHtml } from '../src/parsers/html.js';
import { runChecks } from '../src/checks.js';

const FIXTURE = `<!DOCTYPE html>
<html>
<head><title>Fixture</title></head>
<body>
  <img src="hero.png">
  <img src="deco.png" alt="">
  <img src="hidden.png" aria-hidden="true">
  <img src="role.png" role="presentation">
  <button></button>
  <button aria-label="Close">×</button>
  <button><img src="i.png" alt="Save"></button>
  <a href="/x"></a>
  <a href="/y">Pricing</a>
  <input type="text" placeholder="Name">
  <label for="email">Email</label><input id="email" type="email">
  <label>Wrapped <input type="text"></label>
  <input type="submit" value="Go">
  <p style="color: #999999; background-color: #ffffff;">low</p>
  <p style="color: #767676; background-color: #ffffff;">ok</p>
  <p style="color: #999999; background-color: #ffffff; font-size: 24px;">large low</p>
  <div tabindex="2">x</div>
  <div tabindex="0">y</div>
</body>
</html>
`;

describe('HTML checks', () => {
  const doc = parseHtml(FIXTURE, 'fixture.html');
  const findings = runChecks(doc);
  const byRule = (rule: string) => findings.filter((f) => f.ruleId === rule);

  it('flags the missing lang on <html>', () => {
    expect(byRule('html-lang')).toHaveLength(1);
    expect(byRule('html-lang')[0].fix!.after).toContain('lang="en"');
  });

  it('flags only the img without alt', () => {
    const imgFindings = byRule('img-alt');
    expect(imgFindings).toHaveLength(1);
    expect(imgFindings[0].line).toBe(5);
    expect(imgFindings[0].fix!.after).toBe('<img src="hero.png" alt="Describe the image purpose">');
  });

  it('flags only the empty unnamed button', () => {
    const buttonFindings = byRule('button-name');
    expect(buttonFindings).toHaveLength(1);
    expect(buttonFindings[0].line).toBe(9);
  });

  it('flags only the empty link', () => {
    expect(byRule('link-name')).toHaveLength(1);
  });

  it('flags only the unlabeled input', () => {
    const labelFindings = byRule('form-label');
    expect(labelFindings).toHaveLength(1);
    expect(labelFindings[0].line).toBe(14);
  });

  it('flags low inline contrast with a computed fix', () => {
    const contrast = byRule('inline-contrast');
    expect(contrast).toHaveLength(2);
    const normal = contrast.find((f) => f.line === 18)!;
    expect(normal.severity).toBe('warning');
    expect(normal.fix).toBeDefined();
    expect(normal.fix!.after).toMatch(/color: #[0-9a-f]{6}/);
    const large = contrast.find((f) => f.line === 20)!;
    expect(large.message).toContain('3:1');
  });

  it('flags positive tabindex only', () => {
    const tabindex = byRule('positive-tabindex');
    expect(tabindex).toHaveLength(1);
    expect(tabindex[0].fix!.after).toContain('tabindex="0"');
  });

  it('produces error and warning severities from rule metadata', () => {
    expect(findings.every((f) => f.severity === 'error' || f.severity === 'warning')).toBe(true);
    expect(byRule('img-alt')[0].severity).toBe('error');
    expect(byRule('inline-contrast')[0].severity).toBe('warning');
  });
});

import { describe, expect, it } from 'vitest';
import { parseHtml } from '../src/parsers/html.js';
import { runChecks } from '../src/checks.js';
import { summarize } from '../src/scan.js';
import type { ScanResult } from '../src/scan.js';
import { renderMarkdown } from '../src/report/markdown.js';
import { renderJson } from '../src/report/json.js';
import { renderTerminal } from '../src/report/terminal.js';

const SOURCE = `<html><body><img src="a.png"><p style="color:#999;background:#fff">x</p></body></html>`;

function makeResult(): ScanResult {
  const findings = runChecks(parseHtml(SOURCE, 'demo.html'));
  return { target: 'demo', filesScanned: 1, findings, durationMs: 1 };
}

describe('reports', () => {
  const result = makeResult();

  it('summarizes counts by rule and severity', () => {
    const summary = summarize(result);
    expect(summary.errors).toBe(2);
    expect(summary.warnings).toBe(1);
    expect(summary.byRule['img-alt']).toBe(1);
    expect(summary.byRule['html-lang']).toBe(1);
    expect(summary.byRule['inline-contrast']).toBe(1);
  });

  it('renders a Markdown report with fixes', () => {
    const md = renderMarkdown(result);
    expect(md).toContain('# A11yFlow Accessibility Report');
    expect(md).toContain('## Summary by rule');
    expect(md).toContain('**Suggested fix**');
    expect(md).toContain('```css');
    expect(md).toContain('100% locally');
  });

  it('renders valid JSON with summary and findings', () => {
    const parsed = JSON.parse(renderJson(result, '0.1.0'));
    expect(parsed.tool).toBe('a11y-flow');
    expect(parsed.summary.errors).toBe(2);
    expect(parsed.findings).toHaveLength(3);
    expect(parsed.privacy).toBe('local-only');
  });

  it('renders a terminal summary', () => {
    const text = renderTerminal(result);
    expect(text).toContain('Summary:');
    expect(text).toContain('img-alt');
    expect(text).toContain('100% local');
  });
});

import { describe, it, expect, afterEach } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { applySafeFixes } from '../src/fix.js';
import type { Finding } from '@a11yzone/core';

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await rm(dir, { recursive: true, force: true });
  }
});

function makeFinding(overrides: Partial<Finding>): Finding {
  return {
    ruleId: 'html-lang',
    severity: 'error',
    message: 'test',
    file: 'index.html',
    line: 1,
    column: 1,
    snippet: '<html>',
    fix: {
      description: 'test fix',
      before: '<html>',
      after: '<html lang="en">',
      language: 'html',
    },
    ...overrides,
  };
}

describe('applySafeFixes', () => {
  it('does not modify files or create .bak in dryRun mode', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'a11yzone-dry-'));
    tempDirs.push(dir);
    const file = path.join(dir, 'index.html');
    const original = '<html><body>hi</body></html>';
    await writeFile(file, original, 'utf8');

    const report = await applySafeFixes([makeFinding({ file })], { dryRun: true });

    expect(report.dryRun).toBe(true);
    expect(report.totalApplied).toBe(1);
    expect(await readFile(file, 'utf8')).toBe(original);
    expect(existsSync(`${file}.bak`)).toBe(false);
  });

  it('applies safe fixes, skips inline-contrast, and creates .bak', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'a11yzone-fix-'));
    tempDirs.push(dir);
    const file = path.join(dir, 'page.html');
    const original = '<html><body style="color: #999; background: #fff;"><div tabindex="2">x</div></body></html>';
    await writeFile(file, original, 'utf8');

    const findings: Finding[] = [
      makeFinding({ file, line: 1, column: 1 }),
      makeFinding({
        file,
        ruleId: 'positive-tabindex',
        severity: 'warning',
        line: 1,
        column: 55,
        fix: {
          description: 'fix tabindex',
          before: '<div tabindex="2">',
          after: '<div tabindex="0">',
          language: 'html',
        },
      }),
      makeFinding({
        file,
        ruleId: 'inline-contrast',
        severity: 'warning',
        line: 1,
        column: 19,
        fix: {
          description: 'contrast',
          before: 'color: #999;',
          after: 'color: #555;',
          language: 'html',
        },
      }),
    ];

    const report = await applySafeFixes(findings, { dryRun: false });

    expect(report.totalApplied).toBe(2);
    expect(report.totalSkipped).toBe(1);
    expect(existsSync(`${file}.bak`)).toBe(true);
    expect(await readFile(`${file}.bak`, 'utf8')).toBe(original);

    const updated = await readFile(file, 'utf8');
    expect(updated).toContain('<html lang="en">');
    expect(updated).toContain('<div tabindex="0">');
    expect(updated).toContain('color: #999;');
  });
});
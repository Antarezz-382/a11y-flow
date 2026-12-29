import fg from 'fast-glob';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import type { Finding, ScanSummary } from '@a11y-flow/core';
import { parseHtml } from './parsers/html.js';
import { parseJsx } from './parsers/jsx.js';
import { runChecks } from './checks.js';

export interface ScanResult {
  target: string;
  filesScanned: number;
  findings: Finding[];
  durationMs: number;
}

const DEFAULT_IGNORE = [
  '**/node_modules/**',
  '**/dist/**',
  '**/build/**',
  '**/.git/**',
  '**/coverage/**',
  '**/.next/**',
  '**/out/**',
];

const PATTERNS = ['**/*.html', '**/*.htm', '**/*.jsx', '**/*.tsx'];

export async function scanPath(target: string, exclude: string[] = []): Promise<ScanResult> {
  const started = Date.now();
  const absoluteTarget = path.resolve(target);
  const info = await stat(absoluteTarget);

  let files: string[];
  if (info.isFile()) {
    files = [absoluteTarget];
  } else {
    files = await fg(PATTERNS, {
      cwd: absoluteTarget,
      absolute: true,
      ignore: [...DEFAULT_IGNORE, ...exclude],
    });
    files.sort();
  }

  const findings: Finding[] = [];
  for (const file of files) {
    const source = await readFile(file, 'utf8');
    const displayPath = path.relative(process.cwd(), file) || path.basename(file);
    const ext = path.extname(file).toLowerCase();
    const doc =
      ext === '.jsx' || ext === '.tsx'
        ? parseJsx(source, displayPath)
        : parseHtml(source, displayPath);
    findings.push(...runChecks(doc));
  }

  findings.sort(
    (a, b) =>
      a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column,
  );

  return {
    target,
    filesScanned: files.length,
    findings,
    durationMs: Date.now() - started,
  };
}

export function summarize(result: ScanResult): ScanSummary {
  const byRule: Record<string, number> = {};
  let errors = 0;
  let warnings = 0;
  for (const f of result.findings) {
    byRule[f.ruleId] = (byRule[f.ruleId] ?? 0) + 1;
    if (f.severity === 'error') errors++;
    else warnings++;
  }
  return { filesScanned: result.filesScanned, errors, warnings, byRule };
}

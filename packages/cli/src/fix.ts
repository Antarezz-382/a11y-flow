import { copyFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Finding } from '@a11yzone/core';

export interface FixOptions {
  dryRun?: boolean;
  includeImgAltTodo?: boolean;
}

export interface FileFixSummary {
  file: string;
  applied: number;
  skipped: number;
  backupPath?: string;
}

export interface FixReport {
  dryRun: boolean;
  filesChanged: number;
  totalApplied: number;
  totalSkipped: number;
  files: FileFixSummary[];
}

interface PendingEdit {
  line: number;
  column: number;
  before: string;
  after: string;
  ruleId: string;
}

const BASE_SAFE_RULES = new Set(['html-lang', 'positive-tabindex']);

function lineColToIndex(content: string, line: number, column: number): number {
  const lines = content.split(/\r?\n/);
  const lineIdx = Math.max(0, Math.min(line - 1, lines.length - 1));
  let offset = 0;
  for (let i = 0; i < lineIdx; i++) {
    offset += lines[i].length + 1;
  }
  return offset + Math.max(0, column - 1);
}

function buildEdit(finding: Finding, content: string, opts: FixOptions): PendingEdit | null {
  const safeRules = new Set(BASE_SAFE_RULES);
  if (opts.includeImgAltTodo) safeRules.add('img-alt');
  if (!safeRules.has(finding.ruleId) || !finding.fix) return null;

  const { before, after } = finding.fix;
  if (!before || !after || before === after) return null;

  const startHint = lineColToIndex(content, finding.line, finding.column);
  const windowStart = Math.max(0, startHint - 64);
  const slice = content.slice(windowStart, windowStart + 512);
  const relIdx = slice.indexOf(before);

  if (relIdx === -1) return null;

  let replacement = after;
  if (finding.ruleId === 'img-alt' && !finding.file.endsWith('x')) {
    // HTML placeholder yang jelas agar tidak dianggap selesai oleh manusia
    replacement = `${after} <!-- TODO: describe -->`;
  }

  return {
    line: finding.line,
    column: finding.column,
    before,
    after: replacement,
    ruleId: finding.ruleId,
  };
}

export async function applySafeFixes(
  findings: Finding[],
  opts: FixOptions = {},
): Promise<FixReport> {
  const byFile = new Map<string, Finding[]>();
  for (const f of findings) {
    const list = byFile.get(f.file) ?? [];
    list.push(f);
    byFile.set(f.file, list);
  }

  const report: FixReport = {
    dryRun: Boolean(opts.dryRun),
    filesChanged: 0,
    totalApplied: 0,
    totalSkipped: 0,
    files: [],
  };

  for (const [file, fileFindings] of byFile.entries()) {
    const absPath = path.resolve(file);
    const original = await readFile(absPath, 'utf8');
    let updated = original;
    let applied = 0;
    let skipped = 0;

    // Urutkan dari baris/kolom paling bawah agar edit tidak menggeser offset di atas
    const sorted = [...fileFindings].sort((a, b) => b.line - a.line || b.column - a.column);

    for (const f of sorted) {
      const edit = buildEdit(f, updated, opts);
      if (!edit) {
        skipped++;
        continue;
      }

      const hint = lineColToIndex(updated, edit.line, edit.column);
      const searchFrom = Math.max(0, hint - 64);
      const idx = updated.indexOf(edit.before, searchFrom);
      if (idx === -1 || idx > searchFrom + 512) {
        skipped++;
        continue;
      }

      updated = updated.slice(0, idx) + edit.after + updated.slice(idx + edit.before.length);
      applied++;
    }

    if (applied > 0) {
      report.filesChanged++;
      report.totalApplied += applied;
      let backupPath: string | undefined;

      if (!report.dryRun) {
        backupPath = `${absPath}.bak`;
        await copyFile(absPath, backupPath);
        await writeFile(absPath, updated, 'utf8');
      }

      report.files.push({ file, applied, skipped, backupPath });
    } else if (skipped > 0) {
      report.files.push({ file, applied: 0, skipped });
    }

    report.totalSkipped += skipped;
  }

  return report;
}
import pc from 'picocolors';
import { RULES } from '@a11y-mate/core';
import type { Finding } from '@a11y-mate/core';
import { summarize } from '../scan.js';
import type { ScanResult } from '../scan.js';

function renderFinding(f: Finding): string {
  const meta = RULES[f.ruleId];
  const badge =
    f.severity === 'error' ? pc.red('✖ error') : pc.yellow('⚠ warning');
  const lines = [
    `  ${badge} ${pc.bold(f.ruleId)} ${pc.dim(`${f.line}:${f.column}`)} — ${f.message}`,
  ];
  if (meta) {
    lines.push(pc.dim(`    WCAG ${meta.wcag.join(', ')} · ${meta.docsUrl}`));
  }
  if (f.fix) {
    lines.push(pc.dim('    before: ') + pc.red(f.fix.before));
    lines.push(pc.dim('    after:  ') + pc.green(f.fix.after));
    lines.push(pc.dim(`    ${f.fix.description}`));
  }
  return lines.join('\n');
}

export function renderTerminal(result: ScanResult): string {
  const summary = summarize(result);
  const out: string[] = [];
  out.push(pc.bold(pc.cyan('\nA11yMate — accessibility scan')));
  out.push(pc.dim(`target: ${result.target} · ${result.filesScanned} file(s) · ${result.durationMs}ms\n`));

  if (result.findings.length === 0) {
    out.push(pc.green('✔ No issues found in scanned files.'));
    out.push(
      pc.dim(
        'Note: static checks cover a subset of WCAG. Test with a screen reader and the A11yMate browser extension too.',
      ),
    );
  } else {
    let currentFile = '';
    for (const f of result.findings) {
      if (f.file !== currentFile) {
        currentFile = f.file;
        out.push(pc.bold(pc.underline(f.file)));
      }
      out.push(renderFinding(f));
      out.push('');
    }
  }

  const parts = [
    summary.errors > 0 ? pc.red(`${summary.errors} error(s)`) : pc.green('0 errors'),
    summary.warnings > 0 ? pc.yellow(`${summary.warnings} warning(s)`) : pc.green('0 warnings'),
  ];
  out.push(`${pc.bold('Summary:')} ${parts.join(', ')} across ${summary.filesScanned} file(s).`);
  out.push(pc.dim('🔒 100% local scan — no network requests were made.'));
  out.push(pc.dim('Tip: --format md --output report.md for a shareable report.\n'));
  return out.join('\n');
}

import { Command } from 'commander';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import pc from 'picocolors';
import { RULES } from '@a11y-flow/core';
import { scanPath, summarize } from './scan.js';
import { renderTerminal } from './report/terminal.js';
import { renderMarkdown } from './report/markdown.js';
import { renderJson } from './report/json.js';
import pkg from '../package.json';

const program = new Command();

program
  .name('a11y-flow')
  .description(
    'Scan local HTML/JSX/TSX for accessibility issues and get ready-to-paste fixes.\n100% offline — no data ever leaves your machine.',
  )
  .version(pkg.version);

program
  .command('scan')
  .description('Scan a file or folder for accessibility issues')
  .argument('<path>', 'file or directory to scan')
  .option('-f, --format <format>', 'output format: terminal | json | md', 'terminal')
  .option('-o, --output <file>', 'write the report to a file (json/md)')
  .option('--strict', 'exit with code 1 on warnings too')
  .option('--exclude <globs...>', 'extra glob patterns to ignore')
  .action(async (target: string, opts: { format: string; output?: string; strict?: boolean; exclude?: string[] }) => {
    const format = opts.format.toLowerCase();
    if (!['terminal', 'json', 'md'].includes(format)) {
      console.error(pc.red(`Unknown format "${opts.format}". Use terminal, json or md.`));
      process.exitCode = 2;
      return;
    }
    if (opts.output && format === 'terminal') {
      console.error(pc.red('--output requires --format json or --format md.'));
      process.exitCode = 2;
      return;
    }

    const result = await scanPath(target, opts.exclude ?? []);
    const summary = summarize(result);

    let report: string;
    if (format === 'json') report = renderJson(result, pkg.version);
    else if (format === 'md') report = renderMarkdown(result);
    else report = renderTerminal(result);

    if (opts.output) {
      const outPath = path.resolve(opts.output);
      await mkdir(path.dirname(outPath), { recursive: true });
      await writeFile(outPath, report + '\n', 'utf8');
      console.log(pc.green(`Report written to ${opts.output}`));
      console.log(
        `${summary.errors} error(s), ${summary.warnings} warning(s) in ${summary.filesScanned} file(s).`,
      );
    } else {
      console.log(report);
    }

    const failed = summary.errors > 0 || (opts.strict && summary.warnings > 0);
    process.exitCode = failed ? 1 : 0;
  });

program
  .command('rules')
  .description('List all built-in rules')
  .action(() => {
    console.log(pc.bold('\nA11yFlow built-in rules\n'));
    for (const rule of Object.values(RULES)) {
      const badge = rule.severity === 'error' ? pc.red('error  ') : pc.yellow('warning');
      console.log(`${badge} ${pc.bold(rule.id)} ${pc.dim(`(WCAG ${rule.wcag.join(', ')})`)}`);
      console.log(`         ${rule.description}\n`);
    }
    console.log(pc.dim('The browser extension runs the full axe-core rule set on live pages.'));
  });

program.parseAsync(process.argv).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(pc.red(`a11y-flow: ${message}`));
  process.exitCode = 2;
});

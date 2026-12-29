import { summarize } from '../scan.js';
import type { ScanResult } from '../scan.js';

export function renderJson(result: ScanResult, version: string): string {
  return JSON.stringify(
    {
      tool: 'a11y-flow',
      version,
      generatedAt: new Date().toISOString(),
      target: result.target,
      privacy: 'local-only',
      summary: summarize(result),
      findings: result.findings,
    },
    null,
    2,
  );
}

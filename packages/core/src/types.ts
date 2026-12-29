export type Severity = 'error' | 'warning';

export type Impact = 'minor' | 'moderate' | 'serious' | 'critical';

export interface RuleMeta {
  id: string;
  title: string;
  severity: Severity;
  impact: Impact;
  wcag: string[];
  description: string;
  docsUrl: string;
}

export interface FixSuggestion {
  description: string;
  before: string;
  after: string;
  language: 'html' | 'jsx' | 'css';
}

export interface Finding {
  ruleId: string;
  severity: Severity;
  message: string;
  file: string;
  line: number;
  column: number;
  snippet: string;
  fix?: FixSuggestion;
}

export interface ScanSummary {
  filesScanned: number;
  errors: number;
  warnings: number;
  byRule: Record<string, number>;
}

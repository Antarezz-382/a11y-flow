import type { AxeViolationLike } from '@a11y-mate/core';

export interface AxeRunResult {
  url: string;
  timestamp: string;
  violations: AxeViolationLike[];
  incomplete: AxeViolationLike[];
}

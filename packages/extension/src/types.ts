import type { AxeViolationLike } from '@a11y-flow/core';

export interface AxeRunResult {
  url: string;
  timestamp: string;
  violations: AxeViolationLike[];
  incomplete: AxeViolationLike[];
}

import type { AxeViolationLike } from '@a11y-flow/core';

/**
 * A non-fatal problem that happened while axe-core inspected a same-document or
 * cross-origin iframe. These never invalidate a scan — they are surfaced in a
 * collapsed "Iframe notices" disclosure instead of the primary error view.
 */
export interface IframeNotice {
  kind: 'postMessage-origin' | 'preload-assets' | 'cross-origin-frame';
  message: string;
  count: number;
  /** Origin extracted from the frame URL when available (e.g. widget.example.com). */
  origin: string | null;
}

export interface AxeRunResult {
  url: string;
  timestamp: string;
  violations: AxeViolationLike[];
  incomplete: AxeViolationLike[];
  /** Non-fatal cross-origin iframe noise captured during the scan. */
  iframeNotices?: IframeNotice[];
}

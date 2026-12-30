import { useCallback, useEffect, useMemo, useState } from 'react';
import { enrichAxeViolation } from '@a11y-flow/core';
import type { EnrichedViolation, Impact } from '@a11y-flow/core';
import { classifyScanError, errorMessageOf, scanActiveTab } from './scan.js';
import type { AxeRunResult } from '../types.js';
import { IframeNotices, ViolationCard } from './components.js';

type Phase = 'scanning' | 'done' | 'error';

const IMPACT_ORDER: Record<Impact, number> = {
  critical: 0,
  serious: 1,
  moderate: 2,
  minor: 3,
};

function sortViolations(list: EnrichedViolation[]): EnrichedViolation[] {
  return [...list].sort(
    (a, b) =>
      (IMPACT_ORDER[a.impact] ?? 99) - (IMPACT_ORDER[b.impact] ?? 99) ||
      b.nodes.length - a.nodes.length,
  );
}

function logoUrl(): string {
  try {
    return chrome.runtime.getURL('icons/icon48.png');
  } catch {
    return 'icons/icon48.png';
  }
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function App() {
  const [phase, setPhase] = useState<Phase>('scanning');
  const [result, setResult] = useState<AxeRunResult | null>(null);
  const [error, setError] = useState('');

  const runScan = useCallback(async () => {
    setPhase('scanning');
    setError('');
    try {
      const scanResult = await scanActiveTab();
      setResult(scanResult);
      setPhase('done');
    } catch (err) {
      const message = errorMessageOf(err);
      // Never surface cross-origin iframe noise as a failed audit.
      const classification = classifyScanError(message);
      setError(
        classification.isIframeNoise
          ? 'Scan finished, but a cross-origin iframe blocked inspection. Reload and try again.'
          : message || 'The scan failed.',
      );
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    void runScan();
  }, [runScan]);

  const violations = useMemo(
    () => sortViolations((result?.violations ?? []).map(enrichAxeViolation)),
    [result],
  );
  const incomplete = useMemo(
    () => sortViolations((result?.incomplete ?? []).map(enrichAxeViolation)),
    [result],
  );
  const notices = result?.iframeNotices ?? [];

  const errorCount = violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  ).length;
  const warningCount = violations.length - errorCount;

  let hostname = '';
  try {
    hostname = result ? new URL(result.url).hostname : '';
  } catch {
    hostname = '';
  }

  const scanning = phase === 'scanning';

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <img
            className="logo"
            src={logoUrl()}
            alt=""
            width={28}
            height={28}
          />
          <span className="brand-name">A11yFlow</span>
        </div>
        <button className="btn btn-scan" onClick={() => void runScan()} disabled={scanning}>
          {scanning ? 'Scanning' : 'Re-scan'}
        </button>
      </header>

      {phase === 'scanning' && (
        <div className="state" role="status" aria-live="polite">
          <div className="scan-bar" aria-hidden="true">
            <span />
          </div>
          <p className="state-title">Running axe-core on the active tab</p>
          <p className="state-sub">Collecting violations and manual-review items…</p>
        </div>
      )}

      {phase === 'error' && (
        <div className="state state-error" role="alert">
          <div className="error-card">
            <span className="error-tag">error</span>
            <p className="error-msg">{error}</p>
            <button className="btn btn-small" onClick={() => void runScan()}>
              Try again
            </button>
          </div>
        </div>
      )}

      {phase === 'done' && result && (
        <>
          <div className="context-row">
            <code className="host" title={result.url}>
              {hostname || result.url}
            </code>
            <span className="timestamp">{formatTime(result.timestamp)}</span>
          </div>

          <div className="strip" role="group" aria-label="Scan summary">
            <div className="stat stat-error">
              <span className="stat-num">{errorCount}</span>
              <span className="stat-label">Errors</span>
            </div>
            <div className="stat stat-warning">
              <span className="stat-num">{warningCount}</span>
              <span className="stat-label">Warnings</span>
            </div>
            <div className="stat stat-review">
              <span className="stat-num">{incomplete.length}</span>
              <span className="stat-label">Needs review</span>
            </div>
          </div>

          {violations.length === 0 && incomplete.length === 0 ? (
            <div className="state state-ok">
              <p className="ok-title">
                <span className="ok-dot" aria-hidden="true" />
                No automated violations found
              </p>
              <p className="muted">
                axe-core catches roughly 30–40% of WCAG issues. Still test with a keyboard
                and a screen reader.
              </p>
            </div>
          ) : (
            <>
              {violations.length > 0 && (
                <section className="section">
                  <h2 className="section-head">
                    Violations
                    <span className="section-count">{violations.length}</span>
                  </h2>
                  <div className="list">
                    {violations.map((v, idx) => (
                      <ViolationCard key={`${v.id}-${idx}`} violation={v} />
                    ))}
                  </div>
                </section>
              )}
              {incomplete.length > 0 && (
                <section className="section">
                  <h2 className="section-head">
                    Needs manual review
                    <span className="section-count">{incomplete.length}</span>
                  </h2>
                  <div className="list">
                    {incomplete.map((v, idx) => (
                      <ViolationCard key={`${v.id}-${idx}`} violation={v} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          <IframeNotices notices={notices} />
        </>
      )}

      <footer className="footer">
        <span className="footer-mark" aria-hidden="true">
          <span className="footer-dot" />
          100% local
        </span>
        <span className="footer-sep" aria-hidden="true">
          ·
        </span>
        <span>no data leaves browser</span>
      </footer>
    </div>
  );
}
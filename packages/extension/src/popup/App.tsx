import { useCallback, useEffect, useMemo, useState } from 'react';
import { enrichAxeViolation } from '@a11y-flow/core';
import type { EnrichedViolation, Impact } from '@a11y-flow/core';
import { scanActiveTab } from './scan.js';
import type { AxeRunResult } from '../types.js';
import { ViolationCard } from './components.js';

type Phase = 'scanning' | 'done' | 'error';

const IMPACT_ORDER: Record<Impact, number> = {
  critical: 0,
  serious: 1,
  moderate: 2,
  minor: 3,
};

function sortViolations(list: EnrichedViolation[]): EnrichedViolation[] {
  return [...list].sort(
    (a, b) => IMPACT_ORDER[a.impact] - IMPACT_ORDER[b.impact] || b.nodes.length - a.nodes.length,
  );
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
      setError(err instanceof Error ? err.message : String(err));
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

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <span className="logo" aria-hidden="true">♿</span>
          <div>
            <h1>A11yFlow</h1>
            <p className="tagline">Audit + ready-to-paste fixes</p>
          </div>
        </div>
        <button className="btn" onClick={() => void runScan()} disabled={phase === 'scanning'}>
          {phase === 'scanning' ? 'Scanning…' : 'Re-scan'}
        </button>
      </header>

      {phase === 'scanning' && (
        <div className="state">
          <div className="spinner" aria-hidden="true" />
          <p>Running axe-core on the active tab…</p>
        </div>
      )}

      {phase === 'error' && (
        <div className="state state-error">
          <p>⚠ {error}</p>
        </div>
      )}

      {phase === 'done' && result && (
        <>
          <div className="summary">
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
          <p className="host">{hostname}</p>

          {violations.length === 0 && incomplete.length === 0 ? (
            <div className="state state-ok">
              <p>🎉 No automated violations found.</p>
              <p className="muted">
                Automated checks catch roughly 30–40% of WCAG issues. Still test with a
                keyboard and a screen reader.
              </p>
            </div>
          ) : (
            <>
              {violations.length > 0 && (
                <section>
                  <h2>Violations</h2>
                  {violations.map((v) => (
                    <ViolationCard key={v.id} violation={v} />
                  ))}
                </section>
              )}
              {incomplete.length > 0 && (
                <section>
                  <h2>Needs manual review</h2>
                  {incomplete.map((v) => (
                    <ViolationCard key={v.id} violation={v} />
                  ))}
                </section>
              )}
            </>
          )}
        </>
      )}

      <footer className="footer">
        <span>🔒 100% local — nothing leaves your browser</span>
      </footer>
    </div>
  );
}

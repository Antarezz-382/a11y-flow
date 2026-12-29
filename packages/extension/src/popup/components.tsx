import { useState } from 'react';
import type { EnrichedNode, EnrichedViolation, Impact } from '@a11y-flow/core';
import { highlightElement } from './scan.js';

const IMPACT_LABEL: Record<Impact, string> = {
  critical: 'Critical',
  serious: 'Serious',
  moderate: 'Moderate',
  minor: 'Minor',
};

export function ImpactBadge({ impact }: { impact: Impact }) {
  return <span className={`badge badge-${impact}`}>{IMPACT_LABEL[impact]}</span>;
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="btn btn-small"
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? '✓ Copied' : label}
    </button>
  );
}

function NodeCard({ node }: { node: EnrichedNode }) {
  return (
    <div className="node">
      <pre className="code code-before">{node.html}</pre>
      {node.fix ? (
        <div className="fix">
          <div className="fix-title">Suggested fix</div>
          <p className="fix-desc">{node.fix.description}</p>
          <pre className="code code-after">{node.fix.after}</pre>
          <div className="row">
            <CopyButton text={node.fix.after} label="Copy fix" />
            {node.selector && (
              <button
                className="btn btn-small"
                onClick={() => void highlightElement(node.selector as string)}
              >
                Show on page
              </button>
            )}
          </div>
        </div>
      ) : (
        node.failureSummary && (
          <p className="fix-desc">{node.failureSummary.replace(/^Fix (any|all) of the following:\s*/i, '')}</p>
        )
      )}
    </div>
  );
}

export function ViolationCard({ violation }: { violation: EnrichedViolation }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`card impact-border-${violation.impact}`}>
      <button className="card-head" onClick={() => setOpen(!open)}>
        <ImpactBadge impact={violation.impact} />
        <span className="card-title">{violation.help}</span>
        <span className="card-count">
          {violation.nodes.length}× {open ? '▾' : '▸'}
        </span>
      </button>
      {open && (
        <div className="card-body">
          <div className="meta-row">
            <code className="rule-id">{violation.id}</code>
            {violation.wcag.map((w) => (
              <span key={w} className="wcag-chip">
                WCAG {w}
              </span>
            ))}
            <a href={violation.helpUrl} target="_blank" rel="noreferrer">
              Learn more ↗
            </a>
          </div>
          {violation.nodes.map((node, i) => (
            <NodeCard key={i} node={node} />
          ))}
        </div>
      )}
    </div>
  );
}

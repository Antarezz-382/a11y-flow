import { useState } from "react";
import type { EnrichedNode, EnrichedViolation, Impact } from "@a11y-flow/core";
import type { IframeNotice } from "../types.js";
import { highlightElement } from "./scan.js";

const IMPACT_LABEL: Record<Impact, string> = {
  critical: "Critical",
  serious: "Serious",
  moderate: "Moderate",
  minor: "Minor",
};

/** Severity indicator: a small square dot + monospace label — no chunky pills. */
export function ImpactBadge({ impact }: { impact: Impact }) {
  return (
    <span className={`sev sev-${impact}`}>
      <span className="sev-dot" aria-hidden="true" />
      <span className="sev-label">{IMPACT_LABEL[impact]}</span>
    </span>
  );
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className={`btn btn-small${copied ? " is-copied" : ""}`}
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? "Copied" : label}
    </button>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`chev${open ? " is-open" : ""}`}
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4.5 3L7.5 6L4.5 9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NodeCard({ node }: { node: EnrichedNode }) {
  return (
    <div className="node">
      {node.selector && <code className="node-selector">{node.selector}</code>}
      <div className="diff">
        <div className="diff-line diff-del">
          <span className="diff-sign" aria-hidden="true">
            -
          </span>
          <pre className="diff-code">{node.html}</pre>
        </div>
        {node.fix ? (
          <div className="diff-line diff-add">
            <span className="diff-sign" aria-hidden="true">
              +
            </span>
            <pre className="diff-code">{node.fix.after}</pre>
          </div>
        ) : null}
      </div>
      {node.fix ? (
        <div className="fix">
          <p className="fix-desc">{node.fix.description}</p>
          <div className="row">
            <CopyButton text={node.fix.after} label="Copy fix" />
            {node.selector && (
              <button
                className="btn btn-small btn-ghost"
                onClick={() => void highlightElement(node.selector as string)}
              >
                Show on page
              </button>
            )}
          </div>
        </div>
      ) : node.failureSummary ? (
        <p className="fix-desc">
          {node.failureSummary.replace(
            /^Fix (any|all) of the following:\s*/i,
            "",
          )}
        </p>
      ) : null}
    </div>
  );
}

export function ViolationCard({ violation }: { violation: EnrichedViolation }) {
  const [open, setOpen] = useState(false);
  const nodeCount = violation.nodes.length;
  return (
    <div className={`card impact-${violation.impact}${open ? " is-open" : ""}`}>
      <button
        className="card-head"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <ImpactBadge impact={violation.impact} />
        <span className="card-title">{violation.help}</span>
        <span className="card-count">
          {nodeCount}
          <span className="card-count-unit">
            {nodeCount === 1 ? "node" : "nodes"}
          </span>
        </span>
        <Chevron open={open} />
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
              Docs ↗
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

/**
 * Collapsed-by-default disclosure for non-fatal cross-origin iframe noise
 * (postMessage origin mismatches, preload asset failures). Keeps the primary
 * Errors view clean while still being transparent about what was skipped.
 */
export function IframeNotices({ notices }: { notices: IframeNotice[] }) {
  const [open, setOpen] = useState(false);
  if (notices.length === 0) return null;
  const total = notices.reduce((sum, n) => sum + n.count, 0);
  return (
    <div className="notices">
      <button
        className="notices-head"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <Chevron open={open} />
        <span>Iframe notices</span>
        <span className="notices-count">({total})</span>
        <span className="notices-hint">non-fatal</span>
      </button>
      {open && (
        <ul className="notices-list">
          {notices.map((n) => (
            <li key={n.kind} className="notice">
              <div className="notice-head">
                <code className="notice-kind">{n.kind}</code>
                {n.origin && <code className="notice-origin">{n.origin}</code>}
                {n.count > 1 && (
                  <span className="notice-count">×{n.count}</span>
                )}
              </div>
              <p className="notice-msg">{n.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

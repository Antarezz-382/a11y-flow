import type { AxeRunResult, IframeNotice } from '../types.js';

/**
 * Known non-fatal axe-core noise produced when it walks into third-party
 * iframes (widgets, video embeds, analytics frames). axe-core logs these via
 * `console.error` inside the *page* context rather than rejecting `axe.run`,
 * and some browsers raise them as page-level `error` events — either way they
 * must never fail the audit or drown out real failures.
 */
export const IFRAME_NOISE_PATTERNS: Array<{
  kind: IframeNotice['kind'];
  test: RegExp;
  label: string;
}> = [
  {
    kind: 'postMessage-origin',
    test: /(failed to execute ['"]postMessage['"] on ['"]DOMWindow['"]|postMessage.*targetOrigin|origin.*does not match the recipient)/i,
    label: 'Blocked postMessage on cross-origin iframe',
  },
  {
    kind: 'preload-assets',
    test: /couldn't load preload assets|could not load preload assets/i,
    label: "Couldn't load preload assets",
  },
  {
    kind: 'cross-origin-frame',
    test: /(blocked a frame with origin|SecurityError.*frame|cross-origin frame)/i,
    label: 'Cross-origin frame access',
  },
];

export interface ErrorClassification {
  /** True when the message is recognisable, non-fatal iframe noise. */
  isIframeNoise: boolean;
  /** Which known pattern matched, when `isIframeNoise` is true. */
  kind: IframeNotice['kind'] | null;
  /** Short human label for the notice. */
  label: string | null;
  /** True when the message describes a scan-blocking failure. */
  fatal: boolean;
}

/** Errors that mean the scan genuinely could not run. */
const FATAL_PATTERNS: RegExp[] = [
  /no active tab/i,
  /http\(s\) pages only/i,
  /axe-core failed to load/i,
  /returned no results/i,
  /cannot access/i,
  /receiving end does not exist/i,
  /cannot find module/i,
  /extension context invalidated/i,
];

/**
 * Classify an error message so callers can decide whether to fail the audit,
 * surface a real error, or tuck it away as a collapsed iframe notice.
 */
export function classifyScanError(message: string): ErrorClassification {
  const text = message || '';
  const match = IFRAME_NOISE_PATTERNS.find((p) => p.test.test(text));
  if (match) {
    return { isIframeNoise: true, kind: match.kind, label: match.label, fatal: false };
  }
  return {
    isIframeNoise: false,
    kind: null,
    label: null,
    fatal: FATAL_PATTERNS.some((re) => re.test(text)),
  };
}

/** Extract a hostname from a raw error message such as `https://widget.foo.com/...`. */
export function originFromMessage(message: string): string | null {
  const m = message.match(/https?:\/\/([a-z0-9.-]+)(?::\d+)?/i);
  return m ? m[1] : null;
}

/** Group raw captured messages into de-duplicated, counted notices. */
export function summarizeIframeNotices(messages: string[]): IframeNotice[] {
  const byKind = new Map<IframeNotice['kind'], IframeNotice>();
  for (const msg of messages) {
    const { isIframeNoise, kind, label } = classifyScanError(msg);
    if (!isIframeNoise || !kind) continue;
    const origin = originFromMessage(msg);
    const existing = byKind.get(kind);
    if (existing) {
      existing.count += 1;
      if (!existing.origin && origin) existing.origin = origin;
    } else {
      byKind.set(kind, {
        kind,
        message: label ?? 'Cross-origin iframe',
        count: 1,
        origin,
      });
    }
  }
  return [...byKind.values()];
}

/** Format a thrown value into a message string without losing Error details. */
export function errorMessageOf(value: unknown): string {
  if (value instanceof Error) return value.message || String(value);
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * Everything that runs inside the active tab. Kept as a standalone function
 * (no captured closures) because `chrome.scripting.executeScript` serialises
 * it with `Function.prototype.toString()`.
 */
async function runAxeInPage(): Promise<
  | { ok: true; payload: string; noticeMessages: string[] }
  | { ok: false; fatalMessage: string; noticeMessages: string[] }
> {
  const w = window as unknown as {
    axe?: {
      run: (
        context: Document,
        options: unknown,
      ) => Promise<{ violations: unknown; incomplete: unknown; url: string; timestamp: string }>;
    };
  };

  // Capture console.error / console.warn / window error events during the run:
  // axe-core reports cross-origin iframe failures there (postMessage origin
  // mismatch, preload asset ProgressEvents) instead of rejecting `axe.run`.
  // Only noise-like lines are kept so we never hoard arbitrary page logs.
  const noiseRe =
    /(failed to execute ['"]postMessage['"] on ['"]DOMWindow['"]|couldn't load preload assets|could not load preload assets|blocked a frame with origin|cross-origin frame)/i;

  const originalError = console.error;
  const originalWarn = console.warn;
  const noticeMessages: string[] = [];

  const describe = (args: unknown[]): string =>
    args
      .map((a) => {
        if (typeof a === 'string') return a;
        if (a instanceof Error) return a.message;
        // ProgressEvent objects accompany "Couldn't load preload assets".
        if (typeof ProgressEvent !== 'undefined' && a instanceof ProgressEvent) {
          return 'ProgressEvent';
        }
        return '';
      })
      .filter(Boolean)
      .join(' ');

  const record = (text: string) => {
    if (text && noiseRe.test(text)) noticeMessages.push(text);
  };

  console.error = (...args: unknown[]) => {
    record(describe(args));
    return originalError.apply(console, args as Parameters<typeof console.error>);
  };
  console.warn = (...args: unknown[]) => {
    record(describe(args));
    return originalWarn.apply(console, args as Parameters<typeof console.warn>);
  };

  const onWindowError = (event: ErrorEvent) => {
    record(event.message || (event.error instanceof Error ? event.error.message : ''));
  };
  const onRejection = (event: PromiseRejectionEvent) => {
    const reason: unknown = event.reason;
    record(reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : '');
  };
  window.addEventListener('error', onWindowError);
  window.addEventListener('unhandledrejection', onRejection);

  try {
    if (!w.axe) {
      return { ok: false, fatalMessage: 'axe-core failed to load on this page.', noticeMessages };
    }

    let results: {
      violations: unknown;
      incomplete: unknown;
      url: string;
      timestamp: string;
    };
    try {
      results = await w.axe.run(document, { resultTypes: ['violations', 'incomplete'] });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      // A rejection caused purely by a cross-origin frame is kept as a notice
      // (callers decide via classifyScanError) rather than a failed audit.
      if (noiseRe.test(msg)) {
        return {
          ok: false,
          fatalMessage: msg,
          noticeMessages: [...noticeMessages, msg],
        };
      }
      return { ok: false, fatalMessage: msg || 'axe.run failed in the active tab.', noticeMessages };
    }

    return {
      ok: true,
      payload: JSON.stringify({
        violations: results.violations,
        incomplete: results.incomplete,
        url: results.url,
        timestamp: results.timestamp,
      }),
      noticeMessages,
    };
  } finally {
    console.error = originalError;
    console.warn = originalWarn;
    window.removeEventListener('error', onWindowError);
    window.removeEventListener('unhandledrejection', onRejection);
  }
}

/**
 * Scan the active tab with axe-core. Cross-origin iframe console noise is
 * filtered out and returned as collapsed `iframeNotices`; genuine failures
 * still throw with a human-readable message.
 */
export async function scanActiveTab(): Promise<AxeRunResult> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error('No active tab found.');
  if (!/^https?:/i.test(tab.url ?? '')) {
    throw new Error('A11yZone scans http(s) pages only. Open a website and try again.');
  }

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['axe.min.js'],
  });

  const [injection] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: runAxeInPage,
  });

  const result = injection?.result;

  if (!result) {
    throw new Error('The scan returned no results. Reload the page and try again.');
  }

  if (!result.ok) {
    const classification = classifyScanError(result.fatalMessage);
    if (!classification.isIframeNoise) {
      throw new Error(result.fatalMessage || 'The scan failed in the active tab.');
    }
    // Cross-origin iframe noise that bubbled as an axe rejection: only fatal
    // when there is no result payload; when only notices were collected we
    // surface an empty-but-successful scan below.
    if (!result.noticeMessages.length) {
      throw new Error('The scan returned no results. Reload the page and try again.');
    }
  }

  const payload = result.ok
    ? (JSON.parse(result.payload) as Omit<AxeRunResult, 'iframeNotices'>)
    : ({ violations: [], incomplete: [], url: tab.url ?? '', timestamp: new Date().toISOString() } as Omit<
        AxeRunResult,
        'iframeNotices'
      >);

  const iframeNotices = summarizeIframeNotices(result.noticeMessages);

  return {
    ...payload,
    iframeNotices: iframeNotices.length > 0 ? iframeNotices : undefined,
  };
}

export async function highlightElement(selector: string): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    args: [selector],
    func: (sel: string) => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el) return;
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const previous = el.style.outline;
      el.style.outline = '2px solid #34d399';
      el.style.outlineOffset = '2px';
      window.setTimeout(() => {
        el.style.outline = previous;
      }, 2500);
    },
  });
}
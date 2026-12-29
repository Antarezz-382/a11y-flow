import type { AxeRunResult } from '../types.js';

export async function scanActiveTab(): Promise<AxeRunResult> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error('No active tab found.');
  if (!/^https?:/i.test(tab.url ?? '')) {
    throw new Error('A11yMate scans http(s) pages only. Open a website and try again.');
  }

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['axe.min.js'],
  });

  const [injection] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: async () => {
      const w = window as unknown as {
        axe?: { run: (context: Document, options: unknown) => Promise<unknown> };
      };
      if (!w.axe) throw new Error('axe-core failed to load on this page.');
      const results = (await w.axe.run(document, {
        resultTypes: ['violations', 'incomplete'],
      })) as {
        violations: unknown;
        incomplete: unknown;
        url: string;
        timestamp: string;
      };
      return JSON.parse(
        JSON.stringify({
          violations: results.violations,
          incomplete: results.incomplete,
          url: results.url,
          timestamp: results.timestamp,
        }),
      );
    },
  });

  if (!injection?.result) {
    throw new Error('The scan returned no results. Reload the page and try again.');
  }
  return injection.result as AxeRunResult;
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
      el.style.outline = '3px solid #f59e0b';
      el.style.outlineOffset = '2px';
      window.setTimeout(() => {
        el.style.outline = previous;
      }, 2500);
    },
  });
}

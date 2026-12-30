import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import { classifyScanError, errorMessageOf } from './scan.js';
import './styles.css';

function showFatal(msg: string) {
  const target = document.getElementById('root') ?? document.body;
  target.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'fatal';
  const tag = document.createElement('span');
  tag.className = 'fatal-tag';
  tag.textContent = 'extension error';
  const pre = document.createElement('pre');
  pre.className = 'fatal-msg';
  pre.textContent = msg;
  box.append(tag, pre);
  target.appendChild(box);
}

window.addEventListener('error', (e) => {
  const message = e.message || errorMessageOf(e.error);
  // Cross-origin iframe noise from axe-core is never fatal to the popup.
  if (classifyScanError(message).isIframeNoise) return;
  showFatal(`${message}\n${e.filename ?? ''}:${e.lineno ?? ''}`);
});

window.addEventListener('unhandledrejection', (e) => {
  const message = errorMessageOf(e.reason);
  if (classifyScanError(message).isIframeNoise) return;
  showFatal(`Unhandled rejection: ${message}`);
});

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="fatal">
          <span className="fatal-tag">extension error</span>
          <pre className="fatal-msg">
            {this.state.error.message}
            {'\n'}
            {this.state.error.stack ?? ''}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

const container = document.getElementById('root');
if (!container) {
  showFatal('Missing #root element');
} else {
  try {
    createRoot(container).render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>,
    );
  } catch (err) {
    showFatal(err instanceof Error ? `${err.message}\n${err.stack ?? ''}` : String(err));
  }
}
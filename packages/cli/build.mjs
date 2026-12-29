import { build } from 'esbuild';
import { chmod } from 'node:fs/promises';

await build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  outfile: 'dist/index.js',
  banner: { js: '#!/usr/bin/env node' },
  external: ['commander', 'parse5', 'fast-glob', 'picocolors', 'typescript'],
  logLevel: 'info',
});

await chmod('dist/index.js', 0o755);

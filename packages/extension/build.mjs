import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

await mkdir('dist', { recursive: true });

await build({
  entryPoints: ['src/popup/main.tsx'],
  bundle: true,
  outfile: 'dist/popup.js',
  format: 'iife',
  target: ['chrome110'],
  jsx: 'automatic',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'info',
});

await copyFile('popup.html', 'dist/popup.html');
await copyFile('manifest.json', 'dist/manifest.json');

const axeDir = path.dirname(require.resolve('axe-core'));
await copyFile(path.join(axeDir, 'axe.min.js'), 'dist/axe.min.js');

await mkdir('dist/icons', { recursive: true });
for (const size of [16, 48, 128]) {
  await copyFile(`icons/icon${size}.png`, `dist/icons/icon${size}.png`);
}

console.log('Extension built → packages/extension/dist');
console.log('Load it via chrome://extensions → Developer mode → Load unpacked.');

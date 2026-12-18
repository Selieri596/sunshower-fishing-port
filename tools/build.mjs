// Bundle the ES-module sources in src/ into one classic IIFE script that can be
// opened straight from the filesystem: js/app.js.
//
// Usage (from the project root):
//   npm install --no-save esbuild      # one-time, if there is no local esbuild
//   node tools/build.mjs
//
// `esbuild` is resolved normally first; a copy in scratch/build/node_modules
// (used while developing) is accepted as a fallback so the repo still builds
// after the temporary tooling folder is removed.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let esbuild;
try {
  esbuild = await import('esbuild');
} catch {
  try {
    esbuild = require(path.join(root, 'scratch/build/node_modules/esbuild'));
  } catch {
    console.error('esbuild 未安装。请先在项目根目录执行：npm install --no-save esbuild');
    process.exit(1);
  }
}
const { build } = esbuild;
await build({
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  outfile: path.join(root, 'js/app.js'),
  alias: { three: path.join(root, 'vendor/three/build/three.module.js') },
  minify: false,
  legalComments: 'inline',
  logLevel: 'info',
});
console.log('Built js/app.js');

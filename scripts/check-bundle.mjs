import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGETS = { js: 95_000, css: 12_000 };
const root = 'dist';

const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && /\.(js|css)$/.test(e.name))
  .map((e) => {
    const path = join(e.parentPath, e.name);
    return {
      name: relative(root, path),
      type: e.name.endsWith('.js') ? 'js' : 'css',
      gzip: gzipSync(readFileSync(path), { level: 9 }).length,
    };
  });

const kb = (bytes) => `${(bytes / 1000).toFixed(2)} kB`;
console.table(files.map((f) => ({ file: f.name, gzip: kb(f.gzip) })));

let failed = false;
const summary = Object.entries(BUDGETS).map(([type, budget]) => {
  const total = files.filter((f) => f.type === type).reduce((sum, f) => sum + f.gzip, 0);
  // An empty total means the build is missing, not that it is small.
  const ok = total > 0 && total <= budget;
  failed ||= !ok;
  return { type, total: kb(total), budget: kb(budget), result: ok ? 'ok' : 'FAIL' };
});
console.table(summary);
process.exit(failed ? 1 : 0);

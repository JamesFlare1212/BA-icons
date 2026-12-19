import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { batchFor } from '../dist/esm/generated/batches.js';

const root = new URL('../', import.meta.url);
const { names } = JSON.parse(await readFile(new URL('icons.json', root), 'utf8'));
const entries = Object.values(names);
if (
  new Set(entries).size !== Object.keys(batchFor).length ||
  !entries.every((name) => /^[A-Z][a-zA-Z0-9]+Icon$/.test(name) && Object.hasOwn(batchFor, name))
)
  throw new Error('Inconsistent icon manifest');

// Both formats share the same constructors as the named barrel exports.
// The per-icon subpath never imports the complete index. TypeScript NodeNext
// reads each declaration in the matching module scope.
for (const format of ['esm', 'cjs']) {
  const folder = new URL('dist/' + format + '/', root);
  const dir = new URL('icons/', folder);
  await mkdir(dir, { recursive: true });
  await writeFile(
    new URL('package.json', folder),
    JSON.stringify({ type: format === 'cjs' ? 'commonjs' : 'module' }) + '\n',
  );
  const writeEntry = async (name) => {
    const source = '../generated/icons-' + String(batchFor[name]).padStart(2, '0') + '.js';
    const named = `export { ${name}, ${name} as default } from '${source}';\n`;
    const cjs = `'use strict';\nconst { ${name} } = require('${source}');\nexports.${name} = ${name};\nexports.default = ${name};\n`;
    await writeFile(new URL(name + '.js', dir), format === 'cjs' ? cjs : named);
    await writeFile(new URL(name + '.d.ts', dir), named);
  };
  for (let i = 0; i < entries.length; i += 32)
    await Promise.all(entries.slice(i, i + 32).map(writeEntry));
}
console.log(`Built ${entries.length} SVG components in ESM and CommonJS.`);

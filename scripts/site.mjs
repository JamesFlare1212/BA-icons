import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { iconMetadata } from '@ba/unit-icons/metadata';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(root, file), 'utf8');
const { version } = JSON.parse(read('package.json'));
const output = join(root, 'dist/site');
const folder = join(output, version);
mkdirSync(join(folder, 'catalog'), { recursive: true });

const shapes = {};
for (const { name, category, key } of Object.values(iconMetadata)) {
  const path = (category === 'units' ? 'thumbnails/' : '') + key;
  const svg = read(`artwork/${path}.svg`);
  shapes[name] = [svg.match(/viewBox="([^"]+)"/)[1], svg.slice(svg.indexOf('<path'), svg.indexOf('</svg>')).trim()];
}

for (const file of ['app.js', 'styles.css', 'docs.js', 'ui.js', 'mark.svg']) {
  copyFileSync(join(root, 'site', file), join(folder, file));
}
for (const file of ['metadata.js', 'catalog/descriptions.js']) {
  copyFileSync(join(root, 'dist/esm', file), join(folder, file));
}
writeFileSync(join(folder, 'shapes.js'), [
  `export const version = '${version}';`,
  `export const shapes = ${JSON.stringify(shapes)};`,
].join('\n'));
writeFileSync(join(output, 'index.html'), read('site/index.html').replaceAll('{version}', version));
writeFileSync(join(output, '.nojekyll'), '');
console.log(`Built the BA Icons ${version} site with ${Object.keys(shapes).length} icons.`);

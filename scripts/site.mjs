import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';
import { iconVariants, toSvg } from '@ba/unit-icons/renderer';
import { iconData } from '@ba/unit-icons/data/solid';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(root, file), 'utf8');
const { version } = JSON.parse(read('package.json'));
const output = join(root, 'dist/site');
const folder = join(output, version);
mkdirSync(join(folder, 'catalog/variants'), { recursive: true });

for (const file of ['app.js', 'styles.css', 'docs.js', 'ui.js', 'mark.svg']) {
  copyFileSync(join(root, 'site', file), join(folder, file));
}
for (const file of ['metadata.js', 'game.js', 'resolve.js', 'history.js', 'canvas.js', 'renderer.js', 'data.js',
  'catalog/descriptions.js', 'catalog/selectors.js', 'catalog/releases.js', 'catalog/history.js']) {
  copyFileSync(join(root, 'dist/esm', file), join(folder, file));
}
const history = read('dist/data/history.json');
writeFileSync(join(folder, 'catalog/overrides.js'), `const { drawings, copies } = ${history}
export const overrides = {};
for (const [name, entries] of Object.entries(drawings)) {
  overrides[name] = (version, variant) => entries.find(row =>
    row.variant === variant && row.versions.includes(version))?.data;
}
for (const [name, original] of Object.entries(copies)) overrides[name] = overrides[original];
`);
copyFileSync(join(root, 'dist/data/history.json'), join(folder, 'history.json'));
const archive = { 'NOTICE.md': readFileSync(join(root, 'NOTICE.md')) };
copyFileSync(join(root, 'metadata/versions.json'), join(folder, 'versions.json'));
for (const variant of iconVariants) {
  const module = `catalog/variants/${variant}.js`;
  copyFileSync(join(root, 'dist/esm', module), join(folder, module));
  const json = variant === 'solid' ? 'data.json' : `${variant}.json`;
  const dir = variant === 'solid' ? '' : variant;
  copyFileSync(join(root, 'dist', dir ? 'data' : '', json), join(folder, json));
  for (const name of Object.keys(iconData)) {
    const file = name + '.svg';
    archive[`${variant}/${file}`] = readFileSync(join(root, 'dist/svg', dir, file));
  }
}
const zipOptions = { level: 6, mtime: new Date(2000, 0, 1) };
writeFileSync(join(folder, 'ba-icons.svg.zip'), zipSync(archive, zipOptions));
const { drawings, copies } = JSON.parse(history);
const historical = { 'NOTICE.md': archive['NOTICE.md'] };
const files = {};
for (const [name, entries] of Object.entries(drawings)) {
  for (const { variant, versions, data } of entries) {
    const path = `${variant}/${name}/${versions[0]}.svg`;
    historical[path] = Buffer.from(toSvg(data) + '\n');
    files[path] = versions;
  }
}
historical['index.json'] = Buffer.from(JSON.stringify({ files, copies }, null, 2) + '\n');
writeFileSync(join(folder, 'ba-icons.history.zip'), zipSync(historical, zipOptions));
writeFileSync(join(folder, 'version.js'), `export const version = '${version}';\n`);
writeFileSync(join(output, 'index.html'), read('site/index.html').replaceAll('{version}', version));
writeFileSync(join(output, '.nojekyll'), '');
console.log(`Built the BA Icons ${version} site with ${Object.keys(iconData).length} icons.`);

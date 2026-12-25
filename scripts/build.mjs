import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readArtwork, readVariants, verifyReview } from './artwork.mjs';
import { readHistory, writeHistory } from './history.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const artwork = join(root, 'artwork');
const dist = join(root, 'dist');
const stage = join(dist, '.build');
const catalog = join(stage, 'src/catalog');
const categories = {
  thumbnails: 'units',
  weapons: 'weapons',
  ammo: 'ammo',
  icons: 'attributes',
  chrome: 'controls',
  flags: 'flags',
};
const frame = /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" data-icon="([A-Z][a-zA-Z0-9]+Icon)" viewBox="(-?\d+ -?\d+ [1-9]\d* [1-9]\d*)" fill="currentColor" fill-rule="evenodd">$/;
const layer = /^<path d="((?: *[Mm][0-9lLcCsSqQtTvVhHaA .,+-]+[zZ])+)"(?: fill="(#[0-9a-fA-F]{6})")?\/>$/;

const reviews = JSON.parse(readFileSync(join(artwork, 'reviews.json'), 'utf8'));
const { copies } = JSON.parse(readFileSync(join(root, 'icons.json'), 'utf8'));
const descriptions = JSON.parse(readFileSync(join(root, 'metadata/icons.json'), 'utf8'));
const roles = JSON.parse(readFileSync(join(root, 'metadata/roles.json'), 'utf8'));

function parseSolid(file, source, name, category) {
  const lines = source.trim().split('\n');
  const match = frame.exec(lines.shift());
  if (!category || !match || lines.pop() !== '</svg>')
    throw new Error(`Invalid SVG frame or category in ${file}`);
  const box = match[2];
  if (match[1] !== name || name === 'UnitIcon')
    throw new Error(`Check the public name for ${file} in icons.json`);

  const flag = category === 'flags';
  if (flag ? lines.length < 2 : lines.length !== 1)
    throw new Error(`Expected one silhouette or a layered flag in ${file}`);
  const paths = lines.map((line) => {
    const path = layer.exec(line.trim());
    if (!path || !path[1].startsWith('M') || Boolean(path[2]) !== flag)
      throw new Error(`Invalid path or fill in ${file}`);
    return [path[2], path[1]];
  });
  const [, , width, height] = box.split(' ');
  const square = (category === 'attributes' || category === 'controls') && width === height;
  return { box, path: flag ? paths : paths[0][1], square };
}

function readIcon({ file, source, key, shape, name }) {
  verifyReview(file, reviews[file.slice(0, -4) + '.png'], source);
  const folder = file.split('/')[0];
  const category = Object.hasOwn(categories, folder) && categories[folder];
  return { category, name, key, shape, ...parseSolid(file, source, name, category) };
}

const originals = readArtwork().map(readIcon);
const variants = readVariants(originals);
const sources = new Map(originals.map(icon => [icon.name, icon]));
const icons = [...originals];
for (const [name, copyOf] of Object.entries(copies)) {
  const source = sources.get(copyOf);
  const category = name.startsWith('Ammo') ? 'ammo' : 'weapons';
  if (!/^(Ammo|Weapon)[A-Z0-9][a-zA-Z0-9]*Icon$/.test(name) || source?.category !== category)
    throw new Error(`Invalid model copy: ${name} → ${copyOf}`);
  icons.push({ ...source, name, copyOf });
}
const groups = Object.groupBy(icons, icon => icon.shape);
if (
  originals.length !== Object.keys(reviews).length ||
  icons.length !== Object.keys(descriptions).length ||
  new Set(icons.map(({ name }) => name.toLowerCase())).size !== icons.length
) throw new Error('Expected one review per source and one metadata record per unique public icon name');

function write(file, content) {
  writeFileSync(join(catalog, file), content + '\n');
}

function writeMetadata() {
  const records = {};
  for (const { name, category, key, square, shape, copyOf } of icons) {
    const item = descriptions[name];
    const type = roles[item?.role];
    if (!type || !item.label?.trim() || !item.zh?.trim() || !/^\d+\.\d+\.\d+$/.test(item.since))
      throw new Error(`Missing or invalid metadata for ${name}`);
    const { label, zh, role, family, since, faction, aliases = [] } = item;
    records[name] = {
      name, key, category, label, labelZh: zh, faction, family, since, role,
      roleLabel: type.en, roleZh: type.zh, tags: type.tags, aliases,
      shape, copyOf, sameShape: groups[shape].map(icon => icon.name).filter(n => n !== name),
      width: square ? 24 : 48, height: 24,
    };
  }
  write('descriptions.ts', [
    "import type { IconName } from './index.js';",
    "import type { IconMetadata } from '../metadata.js';",
    `export const iconMetadata: Readonly<Record<IconName, IconMetadata>> = ${JSON.stringify(records)};`,
  ].join('\n'));
}

function writeVersions() {
  const { schemaVersion, latest, aliases, versions, groups } =
    JSON.parse(readFileSync(join(root, 'metadata/versions.json'), 'utf8'));
  const releases = new Set(versions.map(v => v.version));
  const usage = new Map();
  const keys = Object.fromEntries(icons.map(({ name, key }) => [name, key]));
  if (schemaVersion !== 1 || releases.size !== versions.length || !releases.has(latest) ||
      !Object.values(aliases).every(version => releases.has(version)))
    throw new Error('Invalid game version index');
  for (const group of groups) {
    if (!group.versions.every(v => releases.has(v)))
      throw new Error('Unknown game version in icon group');
    for (const name of group.names) {
      if (!Object.hasOwn(keys, name) || usage.has(name)) throw new Error('Invalid versioned icon ' + name);
      usage.set(name, group.versions);
    }
  }
  for (const { versions, bindings } of groups) {
    for (const [, , name] of bindings)
      if (!versions.every(v => usage.get(name)?.includes(v))) throw new Error('Unavailable binding ' + name);
  }
  const history = readHistory(root, sources, usage, variants, parseSolid, latest);
  mkdirSync(join(catalog, 'history'), { recursive: true });
  writeHistory(history, copies, write);
  write('selectors.ts', [
    `export type GameVersion = ${[...releases].map(v => JSON.stringify(v)).join(' | ')};`,
    `export const latestVersion: GameVersion = ${JSON.stringify(latest)};`,
    `export const aliases: Readonly<Record<string, GameVersion>> = ${JSON.stringify(aliases)};`,
    `export const builds = ${JSON.stringify(versions.map(({ version, buildId, channel }) => ({ version, buildId, channel })))} as const;`,
  ].join('\n'));
  write('releases.ts', [
    "import type { VersionInfo } from '../game.js';",
    "import type { GameVersion } from './selectors.js';",
    "import type { IconName } from './index.js';",
    `export const versions: readonly VersionInfo[] = ${JSON.stringify(versions)};`,
    `export const groups: readonly { versions: readonly GameVersion[]; names: readonly IconName[] }[] = ${JSON.stringify(
      groups.filter(g => g.names.length).map(({ versions, names }) => ({ versions, names }))
    )};`,
  ].join('\n'));
  write('bindings.ts', [
    "import type { IconName } from './index.js';",
    "import type { GameVersion, IconKind, IconMatch } from '../versions.js';",
    `export const keys: Readonly<Record<IconName, string>> = ${JSON.stringify(keys)};`,
    'type Binding = readonly [IconKind, number, IconName, IconMatch];',
    'type Group = { versions: readonly GameVersion[]; bindings: readonly Binding[]; optionReplacements?: Readonly<Record<number, number>> };',
    `export const groups: readonly Group[] = JSON.parse(${JSON.stringify(
      JSON.stringify(groups.filter(g => g.bindings.length || g.optionReplacements)
        .map(({ versions, bindings, optionReplacements }) => ({ versions, bindings, optionReplacements })))
    )});`,
  ].join('\n'));
  return history.drawings;
}

function writeGeometry(variant) {
  const drawings = {};
  const links = [];
  for (const { name, box: viewBox, path, shape, square, copyOf } of icons) {
    const width = square ? 24 : 48;
    const source = variant === 'solid' ? shape : copyOf ?? name;
    if (source !== name) {
      links.push(`items.${name} = { ...items.${source}, name: '${name}' };`);
      continue;
    }
    if (variant !== 'solid') {
      drawings[name] = {
        name, variant, viewBox: variants[name].viewBox, width, height: 24,
        strokeWidth: variant === 'outline' ? variants[name].strokeWidth : undefined,
        paths: [{ d: variants[name][variant] }],
      };
      continue;
    }
    const paths = typeof path === 'string' ? [{ d: path }] : path.map(([fill, d]) => ({ fill, d }));
    drawings[name] = { name, viewBox, width, height: 24, paths };
  }
  write(`variants/${variant}.ts`, [
    "import type { IconName } from '../index.js';",
    "import type { IconData } from '../../renderer.js';",
    `const items: Record<IconName, IconData> = JSON.parse(${JSON.stringify(JSON.stringify(drawings))});`,
    ...links,
    'export const iconData: Readonly<typeof items> = items;',
  ].join('\n'));
}

function writeCatalog(historical) {
  const iconNames = {};
  const batchFor = {};
  const batches = [];
  const squareBatches = [];
  const barrel = [];
  const batchSize = 40;
  const reexport = ({ name }) => `export { ${name} } from '../icons/${name}.js';`;

  for (const folder of ['icons', 'categories', 'batches', 'shared', 'variants'])
    mkdirSync(join(catalog, folder), { recursive: true });

  const copied = new Set(Object.values(copies));
  for (const { name, box, path, square, shape, copyOf } of icons) {
    const shared = groups[shape].length > 1;
    const source = copyOf ?? name;
    const hasHistory = !!historical[source];
    const sharedVariants = copied.has(source);
    const args = `'${box}', ${JSON.stringify(path)}, ${square ? 1 : 2}`;
    if (shared && name === shape)
      write(`shared/${shape}.ts`, `export const geometry = [${args}] as const;`);
    if (copied.has(name))
      write(`shared/${name}.variants.ts`, `export const variants = ${JSON.stringify(variants[name])} as const;`);
    write(`icons/${name}.ts`, [
      "import { createIcon } from '../../createIcon.js';",
      ...(hasHistory ? [`import { lookup } from '../history/${source}.js';`] : []),
      ...(shared ? [`import { geometry } from '../shared/${shape}.js';`] : []),
      ...(sharedVariants ? [`import { variants } from '../shared/${source}.variants.js';`] : []),
      `export const ${name} = createIcon('${name}', ${shared ? '...geometry' : args}, ${sharedVariants ? 'variants' : JSON.stringify(variants[name])}${hasHistory ? ', lookup' : ''});`,
      `export default ${name};`,
    ].join('\n'));
  }

  for (const category of Object.values(categories)) {
    const group = icons.filter((icon) => icon.category === category);
    iconNames[category] = group.map((icon) => icon.name);
    barrel.push(`export * from './categories/${category}.js';`);
    write(`categories/${category}.ts`, group.map(reexport).join('\n'));

    for (const square of [false, true]) {
      const members = group.filter((icon) => icon.square === square);
      for (let start = 0; start < members.length; start += batchSize) {
        const batch = members.slice(start, start + batchSize);
        const index = batches.length;
        const file = `batches/${category}-${index}`;
        if (square) squareBatches.push(index);
        for (const { name } of batch) batchFor[name] = index;
        batches.push(`() => import('./${file}.js')`);
        write(file + '.ts', batch.map(reexport).join('\n'));
      }
    }
  }

  write('exports.ts', barrel.join('\n'));
  write('index.ts', [
    `export const iconNames = ${JSON.stringify(iconNames)} as const;`,
    'export type IconCategory = keyof typeof iconNames;',
    'export type IconName<C extends IconCategory = IconCategory> = (typeof iconNames)[C][number];',
  ].join('\n'));
  write('loaders.ts', [
    `export const batches = [\n  ${batches.join(',\n  ')}\n] as const;`,
    `export const squareBatches: readonly number[] = ${JSON.stringify(squareBatches)};`,
    `export const batchFor = ${JSON.stringify(batchFor)} as const;`,
  ].join('\n'));
}

const ts = fileURLToPath(import.meta.resolve('typescript/package.json'));
const { bin } = JSON.parse(readFileSync(ts, 'utf8'));
rmSync(dist, { recursive: true, force: true });
try {
  cpSync(join(root, 'src'), join(stage, 'src'), { recursive: true });
  cpSync(join(root, 'tsconfig.json'), join(stage, 'tsconfig.json'));
  const drawings = writeVersions();
  writeCatalog(drawings);
  writeMetadata();
  for (const variant of ['solid', 'outline', 'compact']) writeGeometry(variant);

  for (const [format, type] of [['esm', 'module'], ['cjs', 'commonjs']]) {
    const outDir = join(dist, format);
    execFileSync(process.execPath, [
      join(dirname(ts), bin.tsc), '-p', stage, '--noEmit', 'false', '--outDir', outDir,
      '--module', format === 'esm' ? 'ESNext' : 'CommonJS',
    ], { cwd: root, stdio: 'inherit' });
    writeFileSync(join(outDir, 'package.json'), JSON.stringify({ type, sideEffects: false }) + '\n');
  }
  const { iconVariants, toSvg } = await import('../dist/esm/renderer.js');
  mkdirSync(join(dist, 'data'));
  writeFileSync(join(dist, 'data/history.json'), JSON.stringify({ drawings, copies }) + '\n');
  for (const variant of iconVariants) {
    const { iconData } = await import(`../dist/esm/catalog/variants/${variant}.js`);
    const svgDir = join(dist, 'svg', variant === 'solid' ? '' : variant);
    mkdirSync(svgDir, { recursive: true });
    const file = variant === 'solid' ? 'data.json' : `data/${variant}.json`;
    writeFileSync(join(dist, file), JSON.stringify(iconData) + '\n');
    for (const item of Object.values(iconData))
      writeFileSync(join(svgDir, item.name + '.svg'), toSvg(item) + '\n');
  }
} finally {
  rmSync(stage, { recursive: true, force: true });
}
console.log(`Built ${icons.length} icons in ESM and CommonJS.`);

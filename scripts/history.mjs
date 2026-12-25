import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
import { parseVariant, verifyReview } from './artwork.mjs';

export function readHistory(root, sources, available, variants, parseSolid, latest) {
  const { schemaVersion, groups } = JSON.parse(readFileSync(join(root, 'metadata/history.json'), 'utf8'));
  assert.equal(schemaVersion, 1);
  const dir = join(root, 'history');
  const reviews = JSON.parse(readFileSync(join(dir, 'reviews.json'), 'utf8'));
  const files = readdirSync(dir, { recursive: true }).filter(key => key.endsWith('.svg')).map(key => key.replaceAll('\\', '/'));
  assert.deepEqual(files.sort(), Object.keys(reviews).sort(), 'Historical SVG and review lists differ');
  const seen = new Set();
  const selected = new Map(files.map(file => [file, []]));
  const defaults = new Map();
  const missing = new Set();
  for (const { versions, records } of groups) {
    for (const [name, solid, outline] of records) {
      assert.ok(sources.has(name) && /^[a-f0-9]{64}$/.test(solid) &&
        (outline === null || /^[a-f0-9]{64}$/.test(outline)), 'Invalid source revision ' + name);
      const builds = available.get(name);
      const base = builds?.includes(latest) ? latest : builds?.at(-1);
      for (const version of versions) {
        const key = name + '/' + version;
        assert.ok(builds?.includes(version) && !seen.has(key), 'Invalid revision ' + key);
        seen.add(key);
      }
      for (const variant of ['solid', 'outline', 'compact']) {
        const digest = variant === 'outline' ? outline ?? solid : solid;
        const key = variant + '/' + name;
        const file = key + '/' + digest + '.svg';
        if (versions.includes(base)) defaults.set(key, file);
        if (selected.has(file)) selected.get(file).push(...versions);
        else missing.add(file);
      }
    }
  }
  for (const file of defaults.values()) {
    assert.ok(!selected.has(file), 'Use the base artwork for the current revision: ' + file);
    missing.delete(file);
  }
  assert.equal(missing.size, 0, 'Missing historical artwork: ' + [...missing].join(', '));
  const drawings = {};
  for (const [file, versions] of selected) {
    assert.ok(versions.length, 'Historical SVG has no source revision: ' + file);
    const [variant, name] = file.split('/');
    const icon = sources.get(name);
    const source = readFileSync(join(dir, file), 'utf8').replaceAll('\r\n', '\n');
    verifyReview(file, reviews[file], source);
    const data = { name, width: icon.square ? 24 : 48, height: 24 };
    if (variant === 'solid') {
      const { box, path } = parseSolid(file, source, name, icon.category);
      data.viewBox = box;
      data.paths = typeof path === 'string' ? [{ d: path }] : path.map(([fill, d]) => ({ fill, d }));
    } else {
      const { viewBox, strokeWidth, d } = parseVariant(name, variant, source);
      Object.assign(data, { viewBox, variant, strokeWidth, paths: [{ d }] });
    }
    (drawings[name] ??= []).push({ variant, versions, data });
  }
  for (const [name, entries] of Object.entries(drawings)) {
    for (const version of available.get(name)) {
      const viewBox = style => entries.find(row => row.variant === style && row.versions.includes(version))
        ?.data.viewBox ?? variants[name].viewBox;
      assert.equal(viewBox('outline'), viewBox('compact'), 'Inconsistent variant viewBox for ' + name + ' in ' + version);
    }
  }
  return { groups, drawings };
}

export function writeHistory(history, copies, write) {
  const reviewed = {};
  const imports = [];
  const resolvers = [];
  for (const [name, drawings] of Object.entries(history.drawings)) {
    reviewed[name] = drawings.map(({ variant, versions }) => ({ variant, versions }));
    write('history/' + name + '.ts', [
      "import type { GameVersion } from '../../game.js';",
      "import type { IconData, IconVariant } from '../../renderer.js';",
      'const entries: { variant: IconVariant; versions: GameVersion[]; data: IconData }[] = ' + JSON.stringify(drawings) + ';',
      'export function lookup(version: GameVersion, variant: IconVariant) {',
      '  return entries.find(row => row.variant === variant && row.versions.includes(version))?.data;',
      '}',
    ].join('\n'));
    imports.push(`import { lookup as ${name} } from './history/${name}.js';`);
    resolvers.push(name);
  }
  for (const [name, source] of Object.entries(copies)) {
    if (reviewed[source]) resolvers.push(name + ': ' + source);
  }
  write('overrides.ts', [
    "import type { IconName } from './index.js';",
    "import type { IconData, IconVariant } from '../renderer.js';",
    "import type { GameVersion } from '../game.js';",
    ...imports,
    'type Lookup = (version: GameVersion, variant: IconVariant) => IconData | undefined;',
    'export const overrides: Partial<Record<IconName, Lookup>> = { ' + resolvers.join(', ') + ' };',
  ].join('\n'));
  write('history.ts', [
    "import type { IconName } from './index.js';",
    "import type { IconVariant } from '../renderer.js';",
    "import type { GameVersion } from './selectors.js';",
    'type Group = { versions: GameVersion[]; records: [IconName, string, string | null][] };',
    'type Review = { variant: IconVariant; versions: GameVersion[] };',
    'export const groups: Group[] = JSON.parse(' + JSON.stringify(JSON.stringify(history.groups)) + ');',
    'export const reviewed: Partial<Record<IconName, Review[]>> = ' + JSON.stringify(reviewed) + ';',
    'export const copies: Partial<Record<IconName, IconName>> = ' + JSON.stringify(copies) + ';',
  ].join('\n'));
}

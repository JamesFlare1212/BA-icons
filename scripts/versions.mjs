import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assetName, artworkSources, names, copies } from './assets.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const check = args.includes('--check');
const units = resolve(args.find(arg => arg !== '--check') ?? join(root, '../BA-Units'));
const { createCatalog } = await import(pathToFileURL(join(units, 'dist/esm/core.js')));
const data = join(units, 'dist/data');
const images = join(units, 'raw/icons');
const text = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = (file, sha256) => {
  const content = text(file);
  if (sha256) assert.equal(hash(content), sha256, 'Checksum mismatch in ' + file);
  return JSON.parse(content);
};

const models = read(join(root, 'metadata/models.json'));
const archive = read(join(images, 'index.json'));
const index = read(join(data, 'index.json'));
const { latest, aliases } = index;
for (const field of ['latest', 'aliases', 'builds', 'channels'])
  assert.deepEqual(index[field], archive[field], 'BA-Units indices disagree on ' + field);
assert.equal(index.schemaVersion, 1);
assert.equal(archive.schemaVersion, 1);
assert.equal(index.versions.length, archive.versions.length);
assert.equal(index.channels.public.at(-1), latest);

const modelIndex = new Map();
for (const [name, labels] of Object.entries(models)) {
  assert.ok(copies[name], 'Unknown model ' + name);
  for (const label of labels) {
    const id = copies[name] + '/' + label;
    assert.ok(!modelIndex.has(id), 'Ambiguous model ' + id);
    modelIndex.set(id, name);
  }
}
const unusedModels = new Set(modelIndex.keys());
const checkedFiles = new Set();
const sources = new Set();
const seen = new Map();
const releases = [];
const bindings = new Map();
const replacements = new Map();
const revisions = new Map();

function record(map, row, version) {
  const key = JSON.stringify(row);
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(version);
}

function verifyImage({ file }) {
  if (checkedFiles.has(file)) return;
  assert.match(file, /^png\/[a-f0-9]{2}\/[a-f0-9]{64}\.png$/);
  assert.equal(hash(readFileSync(join(images, file))), file.slice(7, -4), 'Corrupt ' + file);
  checkedFiles.add(file);
}

function inventory(raw) {
  const assets = new Set();
  for (const [name, pair] of artworkSources(raw)) {
    const digest = key => key ? raw.assets[key].file.slice(7, -4) : null;
    record(revisions, [name, digest(pair.solid), digest(pair.outline)], raw.version);
  }
  for (const asset of Object.values(raw.assets)) {
    const name = assetName(asset);
    if (asset.variant === 'outline' && ['labels', 'weapons', 'ammunition'].includes(asset.category))
      verifyImage(asset);
    if (!name) {
      if (asset.variant === 'default' && ['labels', 'weapons', 'ammunition', 'flags'].includes(asset.category))
        throw new Error(raw.version + ' missing artwork for ' + asset.category + '/' + asset.name);
      continue;
    }
    verifyImage(asset);
    assets.add(name);
    sources.add(name);
  }
  return assets;
}

const fields = [
  ['units', 'units', 'ThumbnailFileName', 'thumbnail'],
  ['weapons', 'weapons', 'HUDIcon', 'hudIcon'],
  ['ammunition', 'ammunitions', 'HUDIcon', 'hudIcon'],
  ['countries', 'countries', 'FlagFileName', 'flag'],
  ['unitOverrides', 'options', 'ThumbnailOverride', 'thumbnailOverride'],
  ['options', 'options', 'OptionPicture', 'picture'],
];
const leaf = value => value?.split(/[\\/]/).at(-1).trim();

function optionModel(row, catalog, resolved, primary) {
  const loadout = row.replaceUnitId != null && row.unitId != null
    ? catalog.getLoadout(row.unitId, [row.id]) : undefined;
  const weaponIds = loadout ? loadout.weapons.map(w => w.weaponId) : row.weaponIds;
  const unit = loadout?.effectiveUnit ?? catalog.units[row.unitId];
  const candidates = primary.startsWith('Ammo')
    ? weaponIds.flatMap(id => unit?.ammoByWeapon[id] ?? [])
      .map(binding => resolved.ammunition.get(binding.ammunitionId))
    : weaponIds.map(id => resolved.weapons.get(id));
  const mounted = candidates.filter(name => name && (copies[name] ?? name) === primary);
  if (copies[mounted[0]] && mounted.every(name => name === mounted[0])) return mounted[0];
}

function audit(catalog, raw) {
  const { version } = catalog;
  const available = inventory(raw);
  const assetCount = available.size;
  const resolved = { weapons: new Map(), ammunition: new Map() };
  const matches = {};
  const unresolved = [];
  for (const [kind, table, field, property] of fields) {
    const rows = catalog[kind === 'unitOverrides' ? 'options' : kind];
    const byId = raw.byId[table];
    for (const [id, refs] of Object.entries(byId))
      if (refs[field]) assert.ok(rows[id], version + ' missing ' + table + '/' + id);
    for (const [id, row] of Object.entries(rows)) {
      const context = [version, table, id, field].join('/');
      assert.equal(String(row.id), id, context);
      const value = leaf(row[property]);
      const ref = kind === 'unitOverrides' ? row.unitIcon : row.icon;
      const keys = byId[id]?.[field];
      if (!value) {
        assert.ok(!keys && ref === null, context);
        continue;
      }
      if (!keys) {
        const issue = raw.unresolved.find(u => u.table.toLowerCase() === table && u.id === row.id &&
          u.field === field && u.value === row[property]);
        assert.ok(issue, 'Undocumented missing asset ' + context);
        unresolved.push(issue);
        continue;
      }
      const assets = keys.map(key => raw.assets[key]);
      assert.ok(assets.length && assets.every(asset => asset?.name.toLowerCase() === value.toLowerCase()), context);
      assets.forEach(verifyImage);
      if (kind === 'options' && value === 'EMPTY') {
        assert.equal(ref, null, context);
        continue;
      }
      assert.ok(ref && Object.hasOwn(names, ref.key), context + ' unknown asset key');
      const primary = names[ref.key];
      assert.equal(copies[ref.name] ?? ref.name, primary, context + ' invalid component');
      let { name, match } = ref;
      assert.ok(['asset', 'model', 'weapon', 'ammunition', 'generic', 'attribute'].includes(match), context);
      const direct = assets.map(assetName).find(Boolean);
      if (kind !== 'options') {
        assert.equal(direct, primary, context + ' raw asset mismatch');
        if (resolved[kind]) {
          const key = primary + '/' + row.internalName.trim();
          if (modelIndex.has(key)) {
            name = modelIndex.get(key);
            match = 'model';
            unusedModels.delete(key);
          }
          resolved[kind].set(row.id, name);
        }
      } else if (direct) {
        if (match === 'generic') {
          name = direct;
          match = 'asset';
        } else assert.equal(primary, direct, context);
      } else if (match === 'asset' || match === 'model') {
        const key = value.replace(/-OptIcon$/i, '');
        assert.ok(['weapons/' + key, 'ammo/AMMO_' + key].includes(ref.key), context);
      }
      if (kind === 'options' && ['weapon', 'ammunition', 'asset', 'model'].includes(match)) {
        const model = optionModel(row, catalog, resolved, copies[name] ?? name);
        if (model) {
          name = model;
          if (match === 'asset') match = 'model';
        }
      }
      available.add(name);
      matches[match] = (matches[match] ?? 0) + 1;
      record(bindings, [kind, row.id, name, match], version);
      if (kind === 'options' && match === 'generic' && row.replaceUnitId != null)
        record(replacements, [row.id, row.replaceUnitId], version);
    }
  }
  assert.deepEqual(unresolved, raw.unresolved);
  for (const name of available) {
    if (!seen.has(name)) seen.set(name, []);
    seen.get(name).push(version);
  }
  return { assetCount, iconCount: available.size, matches, unresolved };
}

for (const entry of index.versions) {
  const { version, buildId, manifestId, channel, releaseDate } = entry;
  const source = archive.versions.find(item => item.version === version);
  assert.match(version, /^\d+\.\d+\.\d+[.\w-]*$/);
  assert.ok(source && Number.isSafeInteger(buildId) && index.channels[channel]?.includes(version), version);
  assert.equal(index.builds[buildId], version);
  assert.equal(entry.path, version + '.json');
  assert.equal(source.path, entry.path);
  assert.match(entry.sha256, /^[a-f0-9]{64}$/);
  assert.match(source.sha256, /^[a-f0-9]{64}$/);
  const catalog = read(join(data, entry.path), entry.sha256);
  const raw = read(join(images, source.path), source.sha256);
  const info = { version, buildId, manifestId, channel, releaseDate };
  for (const [key, value] of Object.entries(info)) assert.equal(catalog[key], value, version + ' ' + key);
  for (const record of [raw, source]) {
    assert.equal(record.version, version);
    assert.equal(record.steamBuildId, buildId);
    assert.equal(record.steamManifestId, manifestId);
    assert.equal(record.channel, channel);
  }
  assert.equal(catalog.schemaVersion, 1);
  assert.equal(raw.schemaVersion, 1);
  const result = audit(createCatalog(catalog, version, { strategy: 'exact' }), raw);
  releases.push({ ...info, ...result, dataSha256: entry.sha256, assetsSha256: source.sha256 });
  for (const issue of result.unresolved) console.warn(version, issue.table, issue.id, issue.value, issue.reason);
}
assert.deepEqual(unusedModels, new Set(), 'Unmatched model rules');
assert.deepEqual(sources, new Set(Object.values(names)), 'Unverified source names');
assert.deepEqual(new Set(seen.keys()), new Set([...sources, ...Object.keys(copies)]), 'Unverified models');

const groups = new Map();
function group(versions) {
  const key = versions.join(',');
  if (!groups.has(key)) groups.set(key, { versions, names: [], bindings: [] });
  return groups.get(key);
}
for (const [name, versions] of [...seen].sort()) group(versions).names.push(name);
for (const [row, versions] of bindings) group(versions).bindings.push(JSON.parse(row));
for (const [row, versions] of replacements) {
  const [id, unitId] = JSON.parse(row);
  (group(versions).optionReplacements ??= {})[id] = unitId;
}
const result = { schemaVersion: 1, latest, aliases, versions: releases, groups: [...groups.values()] };
const content = JSON.stringify(result, null, 2)
  .replace(/\[\n +"\w+",\n +\d+,\n +"\w+",\n +"\w+"\n +\]/g, row => JSON.stringify(JSON.parse(row))) + '\n';
const history = new Map();
for (const [record, versions] of revisions) {
  const key = versions.join(',');
  if (!history.has(key)) history.set(key, { versions, records: [] });
  history.get(key).records.push(JSON.parse(record));
}
const artwork = JSON.stringify({ schemaVersion: 1, groups: [...history.values()] }, null, 2)
  .replace(/\[\n +"\w+",\n +(?:"\w+"|null),\n +(?:"\w+"|null)\n +\]/g, row => JSON.stringify(JSON.parse(row))) + '\n';
for (const [file, value] of [['versions.json', content], ['history.json', artwork]]) {
  const output = join(root, 'metadata', file);
  if (!check) writeFileSync(output, value);
  else if (text(output) !== value) throw new Error('Outdated ' + file + '. Run pnpm sync:versions.');
}
const total = releases.reduce((sum, item) => sum + Object.values(item.matches).reduce((a, b) => a + b, 0), 0);
console.log(releases.length, 'versions,', checkedFiles.size, 'source images,', seen.size, 'icons,', total, 'bindings');

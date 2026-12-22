import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { readArtwork } from '../scripts/artwork.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as icons from '@ba/unit-icons';
import { iconNames } from '@ba/unit-icons/catalog';
import { Icon, isIconName, preloadIcon } from '@ba/unit-icons/dynamic';
import { iconMetadata, searchIcons } from '@ba/unit-icons/metadata';
import { getIconData, iconData, iconVariants, toSvg } from '@ba/unit-icons/data';

const require = createRequire(import.meta.url);
const common = require('@ba/unit-icons');
const dynamic = require('@ba/unit-icons/dynamic');
const manifest = JSON.parse(await readFile(new URL('../icons.json', import.meta.url)));
const originals = Object.values(manifest.names);
const names = [...originals, ...Object.keys(manifest.copies)];

test('standalone SVG, JSON and non-React imports match all published paths and colors', async () => {
  const json = require('@ba/unit-icons/data.json');
  const cjs = require('@ba/unit-icons/data');
  assert.deepEqual(json, iconData);
  assert.equal(Object.keys(json).length, names.length);
  assert.equal(require('@ba/unit-icons/renderer').toSvg, cjs.toSvg);
  for (const name of names) {
    const data = getIconData(name);
    assert.equal(data.name, name);
    const file = require.resolve('@ba/unit-icons/svg/' + name + '.svg');
    const svg = (await readFile(file, 'utf8')).trim();
    assert.equal(toSvg(data), svg);
    assert.equal(cjs.toSvg(cjs.getIconData(name)), svg);
    const react = renderToStaticMarkup(h(icons[name]));
    assert.ok(react.includes(`viewBox="${data.viewBox}"`));
    assert.deepEqual(svg.match(/<path [^/>]+/g), react.match(/<path [^/>]+/g));
  }
  for (const key of ['__proto__', 'constructor', 'missing', null, ['UiFuelIcon']])
    assert.equal(getIconData(key), undefined);
  const safe = toSvg(iconData.RuSu57Icon, { canvas: 'wide', title: 'A & <B>', color: '" data-test="x' });
  assert.ok(safe.includes('width="72" height="24"'));
  assert.ok(safe.includes('<title>A &amp; &lt;B&gt;</title>'));
  assert.ok(!safe.includes(' data-test="'));
});

test('all three variants match their reviewed artwork in React, SVG and isolated data entries', async () => {
  assert.deepEqual(iconVariants, ['solid', 'outline', 'compact']);
  assert.equal(icons.iconVariants, iconVariants);
  const cjs = require('@ba/unit-icons/data');
  for (const variant of iconVariants) {
    const entry = '@ba/unit-icons/data/' + variant;
    const { iconData: records } = await import(entry);
    assert.deepEqual(require(entry + '.json'), records);
    const commonData = require(entry).iconData;
    assert.deepEqual(Object.keys(records).sort(), names.toSorted());
    for (const name of names) {
      const data = getIconData(name, variant);
      assert.equal(data, records[name]);
      assert.equal(cjs.getIconData(name, variant), commonData[name]);
      const file = require.resolve(`@ba/unit-icons/svg/${variant}/${name}.svg`);
      const svg = (await readFile(file, 'utf8')).trim();
      assert.equal(svg, toSvg(data));
      const react = renderToStaticMarkup(h(icons[name], { variant }));
      assert.equal(react, renderToStaticMarkup(h(common[name], { variant })));
      assert.ok(!react.includes(' variant='));
      if (variant === 'solid') {
        assert.equal(data, iconData[name]);
        assert.equal(react, renderToStaticMarkup(h(icons[name])));
        continue;
      }
      const drawing = manifest.copies[name] ?? name;
      const source = await readFile(new URL(`../variants/${variant}/${drawing}.svg`, import.meta.url), 'utf8');
      assert.equal(data.variant, variant);
      assert.equal(data.width, iconMetadata[name].width);
      assert.notDeepEqual(data.paths, iconData[name].paths);
      assert.ok(source.includes(`viewBox="${data.viewBox}"`));
      assert.equal(data.viewBox, getIconData(name, 'compact').viewBox);
      if (variant === 'outline') {
        assert.ok(Number.isFinite(data.strokeWidth) && data.strokeWidth > 0, name);
        assert.ok(source.includes(`stroke-width="${data.strokeWidth}"`), name);
      } else {
        assert.equal(data.strokeWidth, undefined);
      }
      for (const markup of [svg, react]) {
        assert.ok(markup.includes(`data-variant="${variant}"`));
        assert.ok(markup.includes(`viewBox="${data.viewBox}"`));
        assert.deepEqual(markup.match(/<path [^/>]+/g), source.match(/<path [^/>]+/g));
        if (variant === 'outline') {
          assert.ok(markup.includes(`fill="none" stroke="currentColor" stroke-width="${data.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"`), name);
        } else {
          assert.match(markup, /fill="currentColor" fill-rule="evenodd"/);
          assert.ok(!markup.includes(' stroke='));
        }
      }
    }
  }
  for (const value of ['missing', 'constructor', '__proto__', null, ['compact']])
    assert.equal(getIconData(names[0], value), undefined);
  const outline = getIconData('FlagUsaIcon', 'outline');
  assert.ok(toSvg({ ...outline, strokeWidth: undefined }).includes('stroke-width="1.5"'));
  assert.ok(toSvg({ ...outline, strokeWidth: '2" onload="alert(1)' }).includes('stroke-width="2&quot; onload=&quot;alert(1)"'));
  assert.ok(toSvg(outline, { color: '" onload="alert(1)' }).includes('stroke="&quot; onload=&quot;alert(1)"'));
});

test('search preserves source keys and disambiguates mixed alphabets, roles and variants', () => {
  assert.deepEqual(Object.keys(iconMetadata).sort(), names.toSorted());
  for (const [key, name] of Object.entries(manifest.names)) {
    const meta = iconMetadata[name];
    assert.equal(meta.key, key);
    assert.equal(meta.name, name);
    assert.ok(iconNames[meta.category].includes(name));
    assert.ok(meta.label && /\p{Script=Han}/u.test(meta.labelZh));
  }
  assert.equal(searchIcons('RU_T62M-Label')[0].name, 'RuT62MIcon');
  assert.equal(searchIcons('SU-57')[0].name, 'RuSu57Icon');
  assert.equal(searchIcons('坦克')[0].role, 'tank');
  assert.equal(searchIcons('美军 坦克')[0].role, 'tank');
  assert.deepEqual(searchIcons('战斧', { category: 'ammo' }).map(x => x.name), ['AmmoTomahawkIcon']);
  assert.ok(searchIcons('艾布拉姆斯 SEP', { role: 'tank', faction: 'us' })
    .some(x => x.name === 'UsM1A2Sepv3Icon'));
  assert.equal(searchIcons('', { since: '2.1.0' }).length, 6);
  assert.deepEqual(require('@ba/unit-icons/metadata').searchIcons('Javelin'), searchIcons('Javelin'));
});

test('a reused HUD image does not make different models aliases or change their factions', () => {
  const ammo = (query, faction) => searchIcons(query, { category: 'ammo', faction }).map(row => row.name);
  assert.deepEqual(ammo('山毛榉', 'ru'), ['AmmoBukM2Icon', 'AmmoBukM3Icon']);
  assert.deepEqual(ammo('BUK', 'us'), []);
  assert.deepEqual(ammo('RIM-162'), ['AmmoRim162Icon']);
  assert.deepEqual(ammo('RIM-162', 'us'), ['AmmoRim162Icon']);
  assert.deepEqual(ammo('RIM-162', 'ru'), []);
  assert.deepEqual(ammo('ammo/AMMO_BUK_M2'), ['AmmoBukM2Icon', 'AmmoRim162Icon']);
  assert.deepEqual(ammo('IRIS-T SLM'), ['AmmoIrisTSlmIcon']);
  assert.deepEqual(ammo('Spike-SR'), ['AmmoSpikeSrIcon']);
  assert.deepEqual(ammo('Kh-29TD', 'ru'), ['AmmoKh29TdIcon']);
  assert.deepEqual(ammo('M829A4'), ['AmmoM829A4Icon']);
  assert.deepEqual(ammo('7.62x51mm', 'shared'), ['Ammo762X51MmIcon']);
  assert.deepEqual(searchIcons('双方共用'), searchIcons('', { faction: 'shared' }));
  assert.deepEqual(searchIcons('Buk M2', { category: 'units' }).map(row => row.name), ['RuBukM2Icon']);
  assert.equal(iconMetadata.WeaponZu232Icon.faction, 'shared');
  assert.equal(iconMetadata.WeaponAtacmsMissileOldIcon.role, 'ballistic-missile');
  assert.equal(iconMetadata.WeaponInfAn94Icon.family, 'AN-94');
});

test('both builds preserve tree shaking and avoid undeclared CSS type dependencies', async () => {
  const esm = import.meta.resolve('@ba/unit-icons');
  const cjs = pathToFileURL(require.resolve('@ba/unit-icons'));
  for (const entry of [esm, cjs]) {
    const metadata = new URL('package.json', entry);
    const { sideEffects } = JSON.parse(await readFile(metadata, 'utf8'));
    assert.equal(sideEffects, false, metadata.href);
    const types = await readFile(new URL('createIcon.d.ts', entry), 'utf8');
    assert.doesNotMatch(types, /['"]csstype['"]/);
  }
});

test('lazy placeholders reserve the same square and wide frames as the icons', async () => {
  for (const [name, height] of [['UiFuelIcon', 36], ['AmmoAim9MIcon', 18], ['FlagMixedIcon', 18]]) {
    const props = { name, size: 36, variant: 'outline' };
    const pending = renderToStaticMarkup(h(Icon, props));
    assert.ok(pending.includes(`data-pending-icon="${name}"`));
    assert.ok(!pending.includes('variant='));
    assert.ok(pending.includes(`width="36" height="${height}"`));
    await preloadIcon(name);
    const ready = renderToStaticMarkup(h(Icon, props));
    assert.ok(ready.includes(`width="36" height="${height}"`));
    assert.ok(ready.includes(`data-icon="${name}"`));
    assert.ok(ready.includes('data-variant="outline"'));
  }
});

test('canvas presets size lazy placeholders and static graphics without leaking attributes', async () => {
  const name = 'RuSu57Icon';
  for (const [canvas, ratio] of Object.entries(icons.iconCanvases)) {
    const pending = renderToStaticMarkup(h(Icon, { name, canvas }));
    const fixed = renderToStaticMarkup(h(icons[name], { canvas }));
    for (const markup of [pending, fixed]) {
      assert.ok(markup.includes(`width="${ratio * 24}" height="24"`));
      assert.ok(!markup.includes('canvas='));
    }
    assert.ok(pending.includes('data-pending-icon'));
  }
  await preloadIcon(name);
  for (const props of [
    { canvas: 'wide', size: 90 }, { canvas: 'square', size: '1.5em' },
    { canvas: 'extra-wide', width: 72, height: 40 },
  ]) {
    const ready = renderToStaticMarkup(h(Icon, { name, ...props }));
    assert.equal(ready, renderToStaticMarkup(h(icons[name], props)));
  }
  assert.match(renderToStaticMarkup(h(icons.UiFuelIcon, { canvas: 'wide', size: 90 })), /width="90" height="30"/);
});

test('wide frames enlarge long drawings without stretching or changing the default size', () => {
  for (const name of ['AmmoTomahawkIcon', 'Weapon2A72Icon']) {
    for (const variant of ['outline', 'compact']) {
      const data = getIconData(name, variant);
      const [, , width, height] = data.viewBox.split(' ').map(Number);
      assert.ok(width / height >= 4, name);
      assert.match(toSvg(data), /width="48" height="24"/);
      const wide = renderToStaticMarkup(h(icons[name], { variant, canvas: 'extra-wide' }));
      assert.match(wide, /width="96" height="24"/);
      assert.ok(wide.includes(`viewBox="${data.viewBox}" preserveAspectRatio="xMidYMid meet"`), name);
    }
  }
});

test('shared drawings retain independent names, imports and accessible identities', () => {
  const related = Object.values(iconMetadata).filter(row => row.sameShape.length);
  assert.equal(related.filter(row => !row.copyOf && row.sameShape.some(n => !iconMetadata[n].copyOf)).length, 48);
  for (const [name, source] of Object.entries(manifest.copies)) {
    const row = iconMetadata[name];
    assert.ok(originals.includes(source));
    assert.equal(row.copyOf, source);
    assert.equal(row.key, iconMetadata[source].key);
    assert.equal(row.category, iconMetadata[source].category);
    assert.ok(searchIcons(row.label, { category: row.category, faction: row.faction }).includes(row));
    assert.ok(row.sameShape.includes(source));
    assert.notEqual(icons[name], icons[source]);
    for (const variant of iconVariants) {
      assert.deepEqual(getIconData(name, variant), { ...getIconData(source, variant), name });
    }
  }
  for (const row of related) {
    for (const other of row.sameShape) {
      assert.ok(iconMetadata[other].sameShape.includes(row.name));
      const shape = name => renderToStaticMarkup(h(icons[name])).replace(`data-icon="${name}"`, '');
      assert.equal(shape(row.name), shape(other));
      assert.notEqual(icons[row.name], icons[other]);
    }
  }
});

test('category exports match the catalog and cover each public name exactly once', async () => {
  assert.deepEqual(require('@ba/unit-icons/catalog').iconNames, iconNames);
  assert.deepEqual(Object.values(iconNames).flat().sort(), names.toSorted());
  const categories = {
    units: 'RuSu57Icon',
    weapons: 'WeaponInfM4A1Icon',
    ammo: 'AmmoAim9MIcon',
    attributes: 'UiFuelIcon',
    controls: 'ChromeAccuracyIcon',
    flags: 'FlagUsaIcon',
  };
  assert.deepEqual(Object.keys(iconNames).sort(), Object.keys(categories).sort());
  for (const [category, example] of Object.entries(categories)) {
    const path = '@ba/unit-icons/categories/' + category;
    const esm = await import(path);
    const cjs = require(path);
    assert.ok(iconNames[category].includes(example));
    assert.deepEqual(Object.keys(esm).sort(), iconNames[category].toSorted());
    assert.deepEqual(Object.keys(cjs).sort(), Object.keys(esm).sort());
    for (const name of iconNames[category]) {
      assert.equal(esm[name], icons[name]);
      assert.equal(cjs[name], common[name]);
    }
  }
});

test('the original unit API uses the same dynamic loader and component factory', () => {
  for (const mod of [icons, common, dynamic]) {
    assert.equal(mod.UnitIcon, mod.Icon);
    assert.equal(mod.preloadUnitIcon, mod.preloadIcon);
    assert.equal(mod.isUnitIconName, mod.isIconName);
  }
  assert.equal(icons.createUnitIcon, icons.createIcon);
  assert.equal(icons.Icon, Icon);
});

test('both export maps resolve every component, subpath and dynamic batch', async () => {
  assert.equal(originals.length, 1472);
  assert.equal(names.length, 1813);
  assert.equal(new Set(names).size, names.length);
  for (const name of names) {
    const path = '@ba/unit-icons/icons/' + name;
    const esm = await import(path);
    const cjs = require(path);
    assert.equal(esm.default, icons[name]);
    assert.equal(esm[name], icons[name]);
    assert.equal(cjs.default, common[name]);
    assert.equal(cjs[name], common[name]);
    assert.equal(await preloadIcon(name), esm.default);
    assert.equal(await dynamic.preloadIcon(name), cjs.default);
    for (const variant of ['outline', 'compact']) {
      const props = { variant, size: 32, color: 'rebeccapurple', style: { opacity: 0.9 } };
      assert.equal(renderToStaticMarkup(h(Icon, { name, ...props })), renderToStaticMarkup(h(esm.default, props)));
    }
    assert.equal(esm.default.displayName, name);
    const svg = renderToStaticMarkup(h(esm.default));
    assert.equal(svg, renderToStaticMarkup(h(cjs.default)));
    assert.match(svg, /<path d="M[^"]+[zZ]"/);
    assert.match(svg, /fill="currentColor"/);
    assert(!/href|<image|<script|<foreignObject|data:image/i.test(svg));
  }
});

test('reviewed artwork keeps its paths, colors and dimensions across import modes', async () => {
  const files = readArtwork();
  assert.equal(files.length, originals.length);
  for (const { file, source } of files) {
    const key = file.slice(0, -4);
    const name = manifest.names[key.replace(/^thumbnails\//, '')];
    assert.ok(isIconName(name), key);
    assert.ok(source.includes('data-icon="' + name + '"'), key);
    const [, box, width, height] = source.match(/viewBox="(-?\d+ -?\d+ (\d+) (\d+))"/);
    const square = /^(icons|chrome)\//.test(key) && width === height;
    const paths = source.match(/<path [^/>]+/g);
    if (key.startsWith('flags/')) {
      assert.ok(paths.length > 1 && paths.every((path) => / fill="#[\da-f]{6}"/i.test(path)), key);
    } else {
      assert.equal(paths.length, 1, key);
      assert.ok(!paths[0].includes(' fill='), key);
    }
    const svg = renderToStaticMarkup(h(icons[name]));
    assert.deepEqual(svg.match(/<path [^/>]+/g), paths, key);
    assert.ok(svg.includes(`viewBox="${box}"`), key);
    assert.ok(svg.includes(`width="${square ? 24 : 48}" height="24"`), key);
    const props = { size: 36, color: 'royalblue', 'aria-label': key };
    await preloadIcon(name);
    const dynamicSvg = renderToStaticMarkup(h(Icon, { name, ...props }));
    assert.equal(dynamicSvg, renderToStaticMarkup(h(icons[name], props)));
    assert.ok(dynamicSvg.includes(`width="36" height="${square ? 36 : 18}"`), key);
  }
});

test('preloaded dynamic icons render on the server with the requested name and dimensions', async () => {
  await preloadIcon('RuSu57Icon');
  const svg = renderToStaticMarkup(h(Icon, { name: 'RuSu57Icon', size: 64, title: 'Su-57' }));
  assert.match(svg, /width="64" height="32"/);
  assert.match(svg, /data-icon="RuSu57Icon"/);
  assert.match(svg, /role="img"/);
  assert.match(svg, /<title [^>]+>Su-57<\/title>/);
  assert(!svg.includes('data-pending-icon'));
});

test('invalid names can never select a file for import', async () => {
  for (const key of [
    '',
    'toString',
    'constructor',
    '__proto__',
    '../index',
    null,
    42,
    ['RuSu57Icon'],
  ]) {
    assert.equal(isIconName(key), false);
    await assert.rejects(preloadIcon(key), TypeError);
  }
  const empty = renderToStaticMarkup(
    h(Icon, { name: 'missing', fallback: h('span', null, 'unknown') }),
  );
  assert.equal(empty, '<span>unknown</span>');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as icons from '@ba/unit-icons';
import { UnitIcon, isUnitIconName, preloadUnitIcon } from '@ba/unit-icons/dynamic';

const require = createRequire(import.meta.url);
const common = require('@ba/unit-icons');
const dynamic = require('@ba/unit-icons/dynamic');
const manifest = JSON.parse(await readFile(new URL('../icons.json', import.meta.url)));
const names = Object.values(manifest.names);

test('both export maps resolve every component, subpath and dynamic batch', async () => {
  assert.equal(names.length, 672);
  assert.equal(new Set(names).size, names.length);
  for (const name of names) {
    const path = '@ba/unit-icons/icons/' + name;
    const esm = await import(path);
    const cjs = require(path);
    assert.equal(esm.default, icons[name]);
    assert.equal(esm[name], icons[name]);
    assert.equal(cjs.default, common[name]);
    assert.equal(cjs[name], common[name]);
    assert.equal(await preloadUnitIcon(name), esm.default);
    assert.equal(await dynamic.preloadUnitIcon(name), cjs.default);
    assert.equal(esm.default.displayName, name);
    const svg = renderToStaticMarkup(h(esm.default));
    assert.equal(svg, renderToStaticMarkup(h(cjs.default)));
    assert.match(svg, /<path d="M[^"]+[zZ]"/);
    assert.match(svg, /fill="currentColor"/);
    assert(!/href|<image|<script|<foreignObject|data:image/i.test(svg));
  }
});

test('preloaded dynamic icons render on the server with the requested name and dimensions', async () => {
  await preloadUnitIcon('RuSu57Icon');
  const svg = renderToStaticMarkup(h(UnitIcon, { name: 'RuSu57Icon', size: 64, title: 'Su-57' }));
  assert.match(svg, /width="64" height="32"/);
  assert.match(svg, /data-icon="RuSu57Icon"/);
  assert.match(svg, /role="img"/);
  assert.match(svg, /<title [^>]+>Su-57<\/title>/);
  assert(!svg.includes('data-pending-icon'));
  assert.equal(icons.UnitIcon, UnitIcon);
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
    assert.equal(isUnitIconName(key), false);
    await assert.rejects(preloadUnitIcon(key), TypeError);
  }
  const empty = renderToStaticMarkup(
    h(UnitIcon, { name: 'missing', fallback: h('span', null, 'unknown') }),
  );
  assert.equal(empty, '<span>unknown</span>');
});

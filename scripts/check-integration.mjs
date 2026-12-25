import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getIconData, iconVariants } from '@ba/unit-icons/data';
import { iconsFor, matchIcon } from '@ba/unit-icons/match';
import { resolveVersion, versions } from '@ba/unit-icons/versions';

const sibling = fileURLToPath(new URL('../../BA-Units/', import.meta.url));
const root = resolve(process.argv[2] ?? sibling);
const units = await import(pathToFileURL(resolve(root, 'dist/esm/core.js')));

function lookup(resolver, selector, options) {
  try {
    const { version, requestedVersion, buildId, fallback, direction, sameSeries } = resolver(selector, options);
    return { version, requestedVersion, buildId, fallback, direction, sameSeries };
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

const selectors = [
  'latest', '1.08', '1.0.6.p', '1.1.0', '1.2', '1.2.2.10', '1.4.0', 27097349,
  '1.1.0.2.PTEStage3_12', '1.5.0.99', 99999999,
];
assert.equal(resolveVersion('latest').version, units.latestVersion);
assert.equal(units.resolveVersion('latest').version, units.latestVersion);
for (const selector of selectors) {
  for (const strategy of ['exact', 'previous', 'nearest']) {
    for (const sameSeriesOnly of [false, true]) {
      const options = { strategy, sameSeriesOnly };
      const expected = lookup(units.resolveVersion, selector, options);
      assert.deepEqual(lookup(resolveVersion, selector, options), expected, JSON.stringify({ selector, ...options }));
      if (expected) {
        assert.equal(iconsFor(selector, options).gameVersion, expected.version);
        if (strategy === 'previous') assert.notEqual(expected.direction, 'newer');
        if (sameSeriesOnly) assert.ok(expected.sameSeries);
      } else {
        assert.throws(() => iconsFor(selector, options), RangeError);
      }
    }
  }
}

const older = { crossSeriesTieBreak: 'older' };
assert.deepEqual(lookup(resolveVersion, '1.4.0', older), lookup(units.resolveVersion, '1.4.0', older));
const historical = await units.loadVersion('1.1.0', { strategy: 'previous' });
const booker = historical.getLoadout(453, [1949]);
assert.equal(matchIcon(booker).gameVersion, historical.version);
assert.throws(() => matchIcon({ ...booker, buildId: booker.buildId + 1 }), RangeError);

let loadouts = 0;
let optionsChecked = 0;
let bindings = 0;
const rendered = new Set();
function checkDrawing(selection, version, context) {
  assert.equal(selection?.gameVersion, version, context);
  const key = version + '/' + selection.name;
  if (rendered.has(key)) return;
  for (const variant of iconVariants) {
    assert.ok(getIconData(selection, variant)?.paths.length, key + '/' + variant);
  }
  rendered.add(key);
}

assert.equal(versions.length, units.versions.length);
for (const release of units.versions) {
  const { version, buildId } = release;
  const info = resolveVersion(buildId, { strategy: 'exact' });
  assert.equal(info.version, version);
  assert.equal(info.manifestId, release.manifestId, version);
  assert.equal(info.dataSha256, release.sha256, version + ' needs a fresh icon index');
  const catalog = await units.loadVersion(version, { strategy: 'exact' });
  const game = iconsFor(catalog);
  for (const kind of ['units', 'options', 'weapons', 'ammunition', 'countries']) {
    for (const row of Object.values(catalog[kind])) {
      const context = version + ' ' + kind + '/' + row.id;
      const raw = game.get(kind, row.id);
      assert.deepEqual(game.match(row), raw, context);
      assert.equal(raw?.name, row.icon?.name, context);
      if (raw) bindings++;
    }
  }

  function checkLoadout(unitId, optionIds) {
    const loadout = catalog.getLoadout(unitId, optionIds);
    const context = version + ' unit ' + unitId + ' options ' + optionIds;
    assert.equal(loadout.buildId, buildId, context);
    const selection = matchIcon(loadout);
    checkDrawing(selection, version, context);
    assert.equal(selection.name, loadout.icon?.name, context);
    loadouts++;
  }

  for (const unit of Object.values(catalog.units)) checkLoadout(unit.id, []);
  for (const row of Object.values(catalog.options)) {
    const context = version + ' option ' + row.id;
    const raw = game.get('options', row.id);
    const override = game.get('unitOverrides', row.id);
    assert.equal(override?.name, row.unitIcon?.name, context);
    if (override) bindings++;
    const display = game.option(row);
    assert.deepEqual(game.option(row.id), display, context);
    if (!row.icon) {
      assert.equal(display, undefined, context);
    } else {
      checkDrawing(display, version, context);
      const replacement = row.unitIcon ?? (row.replaceUnitId ? catalog.getUnit(row.replaceUnitId)?.icon : null);
      const expected = raw?.name === 'UiModificationIcon' && replacement ? replacement : raw;
      assert.equal(display.name, expected?.name, context);
    }
    if (row.unitId != null) checkLoadout(row.unitId, [row.id]);
    optionsChecked++;
  }
  for (const [unitId, prices] of Object.entries(catalog.observedPrices)) {
    for (const signature of Object.keys(prices)) {
      if (signature.includes(',')) checkLoadout(Number(unitId), signature.split(',').map(Number));
    }
  }
}

console.log(versions.length, 'versions,', bindings, 'bindings,', loadouts, 'loadouts,',
  optionsChecked, 'options,', rendered.size, 'versioned icons in', iconVariants.length, 'styles');

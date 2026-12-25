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
import * as games from '@ba/unit-icons/versions';
import { getIconRevision } from '@ba/unit-icons/history';
import { iconsFor, matchIcon } from '@ba/unit-icons/match';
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

test('game versions isolate reassigned IDs, missing assets, PTE options and shared models', () => {
  for (const { getVersionIcon, resolveVersion, isIconInVersion, getIconVersions } of [
    games, require('@ba/unit-icons/versions'),
  ]) {
    assert.equal(resolveVersion().version, games.latestVersion);
    assert.equal(resolveVersion().channel, 'public');
    assert.equal(resolveVersion('1.08').version, '1.0.8.rc2');
    assert.equal(resolveVersion('27097349').channel, 'openbeta');
    for (const key of ['constructor', '__proto__', 0, null, ['1.08']])
      assert.throws(() => resolveVersion(key), RangeError);
    assert.equal(getVersionIcon('units', 718, '1.3.0.1').name, 'Dlc2EstsofIcon');
    assert.equal(getVersionIcon('units', 718, 27569374).name, 'UsOfficerEstIcon');
    assert.equal(getVersionIcon('units', 718, '1.0.7'), undefined);
    assert.equal(getVersionIcon('weapons', 290, '1.1.1'), undefined);
    assert.equal(resolveVersion('1.1.1').unresolved[0].value, 'FLOKS');
    assert.equal(getVersionIcon('weapons', 290, '1.1.1.1').name, 'Weapon2A80VenaIcon');
    assert.equal(getVersionIcon('options', 15, '1.5.0.2').name, 'WeaponMk44Bushmaster2Icon');
    assert.equal(getVersionIcon('options', 1606, '1.5.0.2').name, 'AmmoGrad122ClusterIcon');
    assert.equal(getVersionIcon('options', 107, 27097349).name, 'UiLoadCapacityIcon');
    assert.equal(getVersionIcon('options', 107, '1.3.0.1').name, 'UiArmorIcon');
    assert.equal(getVersionIcon('unitOverrides', 15, '1.5.0.2').name, 'UsIcvDragonIcon');
    assert.equal(getVersionIcon('unitOverrides', 15, '1.0.8'), undefined);
    assert.deepEqual(getVersionIcon('ammunition', 147, '1.5.0.2'), {
      name: 'AmmoAgm65HIcon', key: iconMetadata.AmmoHellfire2Icon.key, match: 'model',
    });
    assert.equal(getVersionIcon('options', 3444, 27097349).name, 'WeaponTowM41AeroIcon');
    assert.deepEqual(getIconVersions('WeaponTowM41AeroIcon'), ['1.2.2.1.3.PTEVLD3']);
    assert.equal(isIconInVersion('WeaponTowM41AeroIcon', 27569374), false);
    assert.equal(getVersionIcon('options', 3444, 27569374), undefined);
    assert.equal(isIconInVersion('__proto__'), false);
  }
  assert.throws(() => searchIcons('', { gameVersion: 'missing' }), RangeError);
  assert.equal(searchIcons('Aero', { gameVersion: 27097349, since: '3.2.0' })[0].name, 'WeaponTowM41AeroIcon');
  assert.deepEqual(searchIcons('', { gameVersion: 27569374, since: '3.2.0' }), []);
});

test('unit replacement options select the actual weapon model sharing the picture', () => {
  for (const [build, id, name] of [
    ['1.5.0.2', 1518, 'WeaponInfMroZIcon'],
    ['1.5.0.2', 1955, 'WeaponInfMetisMIcon'],
    ['1.5.0.2', 1956, 'WeaponInfMetisM1Icon'],
    ['1.5.0.2', 1856, 'WeaponInfJavelinLwcluIcon'],
    ['1.0.8.rc2', 1846, 'WeaponInfM72A10LawIcon'],
  ]) {
    const ref = games.getVersionIcon('options', id, build);
    assert.deepEqual(ref, { name, key: iconMetadata[name].key, match: 'model' });
    assert.equal(iconsFor(build).get('options', id).name, name);
    assert.equal(iconsFor(build).option(id).name, name);
  }
});

test('option display uses only that option’s override or replacement in the selected build', () => {
  for (const api of [{ iconsFor }, require('@ba/unit-icons/match')]) {
    const game = api.iconsFor('1.4.0', { strategy: 'previous' });
    const row = { id: 3114, slotId: 1, replaceUnitId: 637, icon: { name: 'UiModificationIcon' } };
    assert.deepEqual(game.match(row), game.get('options', row));
    assert.equal(game.match(row).name, 'UiModificationIcon');
    assert.equal(game.get('units', row.replaceUnitId).name, 'Dlc3MalvaIcon');
    assert.deepEqual(game.option(row), game.get('unitOverrides', row));
    for (const [id, name] of [
      [3114, 'Dlc3GiatsintKIcon'], [3038, 'Dlc3SpecnazVympelRpoIcon'],
      [1492, 'Dlc3SpecnazVympelIcon'], [1510, 'Dlc3SpecnazAlphaIcon'],
      [3005, 'UiModificationIcon'], [1567, 'UiAmmoTypeIcon'], [1563, 'UiAmmoTypeIcon'],
      [15, 'WeaponMk44Bushmaster2Icon'], [531, 'WeaponS400X16Icon'], [3133, 'AmmoSmerchIcon'],
    ]) {
      const selection = game.option(id);
      assert.deepEqual(selection, { name, gameVersion: '1.3.0.1' });
      assert.deepEqual(game.option({ id }), selection);
      for (const variant of iconVariants) assert.equal(getIconData(selection, variant).name, name);
    }
    assert.equal(game.option({ id: 38, picture: 'EMPTY', replaceUnitId: 637 }), undefined);
    assert.equal(game.option(undefined), undefined);
    assert.equal(game.option(3444), undefined);
    assert.equal(api.iconsFor(27097349).option(3444).name, 'WeaponTowM41AeroIcon');
    assert.equal(api.iconsFor('1.08').option(1510).name, 'WeaponInfShak12Icon');
    assert.equal(api.iconsFor('1.08').option({ id: 520, replaceUnitId: 221 }).name, 'UiModificationIcon');
    assert.equal(api.iconsFor('1.1.0.2').option(520).name, 'RuZsu234IglaIcon');
  }
  assert.equal(games.getOptionIcon(1510), games.getVersionIcon('units', 131));
  assert.equal(games.getVersionIcon('options', 1510).name, 'UiModificationIcon');
  assert.equal(games.getVersionIcon('unitOverrides', 1510), undefined);
});

test('sameSeriesOnly filters fallback candidates and validates options across lookups', () => {
  const limited = { sameSeriesOnly: true };
  const previous = { ...limited, strategy: 'previous' };
  for (const { resolveVersion } of [games, require('@ba/unit-icons/versions')]) {
    assert.equal(resolveVersion('1.4.0', { sameSeriesOnly: false }).version, '1.5.0');
    assert.equal(resolveVersion('1.1.0', limited).version, '1.1.0.2');
    assert.equal(resolveVersion('1.0.12', previous).version, '1.0.8.rc2');
    assert.equal(resolveVersion('1.2', limited).version, '1.2.2.1');
    assert.equal(resolveVersion('1.2.2.1.2.PTEVLD2', limited).buildId, 27097349);
    assert.throws(() => resolveVersion('1.2.2.1.2.PTEVLD2', previous), RangeError);
    assert.throws(() => resolveVersion('1.1.0.2.PTEStage3_12', limited), RangeError);
    assert.throws(() => resolveVersion('1.1.0', { ...limited, strategy: 'exact' }), RangeError);
    for (const exact of ['latest', '1.08', 27097349]) {
      assert.equal(resolveVersion(exact, { ...limited, strategy: 'exact' }), resolveVersion(exact));
      for (const value of ['false', 1, null]) assert.throws(() => resolveVersion(exact, { sameSeriesOnly: value }), TypeError);
    }
  }
  for (const lookup of [
    games.resolveVersion, iconsFor,
    (source, options) => matchIcon('UiFuelIcon', source, options),
    (source, options) => searchIcons('', { gameVersion: source, ...options }),
    (source, options) => games.getVersionIcon('units', 453, source, options),
    (source, options) => games.getOptionIcon(520, source, options),
    (source, options) => getIconRevision('UsBookerIcon', source, options),
  ]) {
    assert.throws(() => lookup('1.4.0', limited), RangeError);
    assert.throws(() => lookup('1.1.0', previous), RangeError);
    assert.throws(() => lookup(games.resolveVersion(), { sameSeriesOnly: 'true' }), TypeError);
  }
  assert.throws(() => searchIcons('', { gameVersion: 'all', sameSeriesOnly: null }), TypeError);
});

test('a bound catalog or loadout cannot drift to its requested version or another Steam build', () => {
  const catalog = games.resolveVersion('1.1.0', { strategy: 'previous' });
  const loadout = { ...catalog, effectiveUnit: { id: 453 }, options: [] };
  const limited = { sameSeriesOnly: true };
  assert.equal(games.resolveVersion(catalog, limited).version, catalog.version);
  assert.equal(iconsFor(loadout, limited).option(520).name, 'UiModificationIcon');
  assert.deepEqual(matchIcon(loadout, undefined, limited), { name: 'UsBookerIcon', gameVersion: '1.0.8.rc2' });
  assert.deepEqual(searchIcons('Booker', { gameVersion: catalog, ...limited }), iconsFor('1.08').search('Booker'));
  for (const broken of [{ ...loadout, buildId: 27097349 }, { ...loadout, version: '1.1.0' }]) {
    assert.throws(() => games.resolveVersion(broken), RangeError);
    assert.throws(() => iconsFor(broken), RangeError);
    assert.throws(() => matchIcon(broken), RangeError);
    assert.throws(() => iconsFor(catalog).match(broken), RangeError);
    assert.throws(() => games.getLoadoutIcon(broken), RangeError);
    assert.throws(() => searchIcons('', { gameVersion: broken }), RangeError);
  }
});

test('BA-Units fallback defaults to nearest for lookups and search', () => {
  const nearest = { strategy: 'nearest' };
  const previous = { strategy: 'previous' };
  for (const { resolveVersion, getVersionIcon, isIconInVersion } of [games, require('@ba/unit-icons/versions')]) {
    const exact = resolveVersion('1.08', nearest);
    assert.equal(exact.requestedVersion, '1.0.8.rc2');
    assert.equal(exact.fallback, false);
    assert.equal(exact.direction, 'exact');
    for (const [selector, options, version, sameSeries, direction] of [
      ['1.0.12', nearest, '1.0.8.rc2', true, 'older'],
      ['1.1.0', nearest, '1.1.0.2', true, 'newer'],
      ['1.1.0', previous, '1.0.8.rc2', false, 'older'],
      ['1.2', nearest, '1.2.2.1', true, 'older'],
      ['1.4.0', nearest, '1.5.0', false, 'newer'],
      ['1.4.0', { crossSeriesTieBreak: 'older' }, '1.3.0.1', false, 'older'],
      ['1.4.0', previous, '1.3.0.1', false, 'older'],
      ['1.2.2.1.2.PTEVLD2', nearest, '1.2.2.1.3.PTEVLD3', true, 'newer'],
    ]) {
      const match = resolveVersion(selector, options);
      if (options.strategy === 'nearest') assert.deepEqual(resolveVersion(selector), match);
      assert.equal(match.version, version);
      assert.equal(match.requestedVersion, selector);
      assert.equal(match.fallback, true);
      assert.equal(match.sameSeries, sameSeries);
      assert.equal(match.direction, direction);
      assert.equal(getVersionIcon('options', 107, selector, options), getVersionIcon('options', 107, match));
      assert.equal(isIconInVersion('WeaponTowM41AeroIcon', selector, options), match.channel === 'openbeta');
    }
    assert.equal(getVersionIcon('ammunition', 456, '1.1.0', previous).name, 'AmmoHellfireLIcon');
    assert.equal(getVersionIcon('ammunition', 456, '1.1.0').name, 'AmmoJagmIcon');
    assert.ok(isIconInVersion('WeaponTowM41AeroIcon', '1.2.2.1.2.PTEVLD2'));
    assert.equal(getVersionIcon('weapons', 290, '1.1.1', nearest), undefined);
    assert.throws(() => resolveVersion('1.0.6.p', previous), RangeError);
    assert.throws(() => resolveVersion('1.1.0', { strategy: 'exact' }), RangeError);
    assert.throws(() => resolveVersion('1.08', { strategy: 'typo' }), RangeError);
    assert.throws(() => resolveVersion('1.08', { crossSeriesTieBreak: 'typo' }), RangeError);
    assert.throws(() => resolveVersion('1.2.2.1.2.PTEVLD2', previous), RangeError);
    for (const selector of [99999999, '27569375', '1.2.notes', '1.2.9007199254740992'])
      assert.throws(() => resolveVersion(selector, nearest), RangeError);
    assert.throws(() => getVersionIcon('units', 1, { version: '1.5.0.2', buildId: 27097349 }), RangeError);
    assert.throws(() => getVersionIcon('units', 1, { version: '1.4.0' }, nearest), RangeError);
  }
  const loadout = { version: '1.0.8.rc2', requestedVersion: '1.1.0', fallback: true };
  assert.equal(games.getVersionIcon('ammunition', 456, loadout).name, 'AmmoHellfireLIcon');
  assert.deepEqual(searchIcons('', { gameVersion: '1.1.0' }), searchIcons('', { gameVersion: '1.1.0.2' }));
  assert.deepEqual(searchIcons('', { gameVersion: loadout }), searchIcons('', { gameVersion: '1.1.0', ...previous }));
});

test('Booker and Delta preserve the original artwork change independently of loadout overrides', () => {
  for (const [id, option, oldVersion, newVersion, name, next] of [
    [453, 1949, '1.0.8.rc2', '1.1.0.2', 'UsBookerIcon', 'UsBooker50MmIcon'],
    [150, 1850, '1.1.0.4', '1.1.1', 'UsDeltaForceIcon', 'UsDeltaForceLrIcon'],
  ]) {
    const old = getIconRevision(name, oldVersion);
    const current = getIconRevision(name, newVersion);
    assert.notEqual(old.solid, current.solid);
    assert.notEqual(old.outline, current.outline);
    assert.deepEqual(old, require('@ba/unit-icons/history').getIconRevision(name, oldVersion));
    assert.equal(getIconRevision(next, oldVersion), undefined);
    const loadout = (version, thumbnailOverride) => ({
      version, effectiveUnit: { id: id === 150 ? 411 : id }, options: [{ id: option, thumbnailOverride }],
    });
    assert.equal(games.getLoadoutIcon(loadout(oldVersion, null)).name, name);
    assert.equal(games.getLoadoutIcon(loadout(newVersion, iconMetadata[next].key)).name, next);
    assert.equal(games.getVersionIcon('units', id, newVersion).name, name);
    for (const variant of iconVariants) {
      const item = getIconData(name, variant, oldVersion);
      assert.notDeepEqual(item.paths, getIconData(name, variant, newVersion).paths);
      assert.deepEqual(item, getIconData(matchIcon(name, oldVersion), variant));
      const markup = renderToStaticMarkup(h(icons[name], { variant, gameVersion: oldVersion }));
      assert.ok(markup.includes(`viewBox="${item.viewBox}"`));
      assert.ok(!markup.includes('gameVersion'));
      assert.deepEqual(markup.match(/<path [^/>]+/g), toSvg(item).match(/<path [^/>]+/g));
    }
  }
  assert.equal(getIconRevision('WeaponInfAk74Icon').sourceName, 'WeaponInfAk74MIcon');
  const before = getIconRevision('RuT90MIcon', '1.1.0.4');
  const after = getIconRevision('RuT90MIcon', '1.1.1');
  assert.equal(before.solid, after.solid);
  assert.notEqual(before.outline, after.outline);
  assert.deepEqual(before.overrides, ['outline']);
  assert.deepEqual(after.overrides, []);
});

test('known asset keys never fall through to a similar model in another build', () => {
  for (const api of [{ iconsFor, matchIcon }, require('@ba/unit-icons/match')]) {
    const old = api.iconsFor('1.08');
    for (const key of ['ammo/AMMO_TOR', 'weapons/S_24', 'icons/Napalm_Icon', 'icons/Anti_Radar_Icon', 'icons/Optics Icon']) {
      assert.equal(old.match(key), undefined, key);
      assert.deepEqual(old.search(key), [], key);
      assert.equal(api.matchIcon(key, '1.0.8.rc2'), undefined, key);
      assert.equal(api.matchIcon(key).name, manifest.names[key]);
      assert.ok(api.iconsFor().search(key).every(item => item.key === key));
    }
    assert.equal(old.match('ammo/AMMO_TOR_M3').name, 'AmmoTorM3Icon');
    assert.equal(old.match('TOR M3').name, 'AmmoTorM3Icon');
    assert.equal(api.matchIcon('ammo/AMMO_BUK_M2').name, 'AmmoBukM2Icon');
  }
});

test('literal labels outrank role names and similar spellings', () => {
  for (const [label, name] of [
    ['Mobility', 'UiMobilityIcon'],
    ['Patriot PAC-2', 'UsPatriotPac2Icon'],
    ['PATRIOT PAC2', 'AmmoPatriotPac2Icon'],
    ['AK 74M', 'WeaponInfAk74MAltIcon'],
    ['AK-74M', 'WeaponInfAk74MIcon'],
    ['苏-35 S', 'RuSu35S4Df2B3Icon'],
  ]) {
    assert.equal(matchIcon(label)?.name, name);
    assert.equal(searchIcons(label.toLowerCase())[0].name, name);
  }
});

test('shared version and binding records cannot corrupt later lookups', () => {
  const versions = games.getIconVersions('UsBookerIcon');
  assert.throws(() => versions.reverse(), TypeError);
  assert.equal(games.getIconVersions('UsDeltaForceIcon').at(-1), games.latestVersion);
  assert.throws(() => { games.resolveVersion().version = '1.0.7.p'; }, TypeError);
  assert.throws(() => { games.getVersionIcon('units', 453).name = 'UsDeltaForceIcon'; }, TypeError);
});

test('renderers validate version selectors and snapshots even without historical drawings', () => {
  for (const name of ['UiFuelIcon', 'UsBookerIcon']) {
    for (const gameVersion of ['invalid', { version: games.latestVersion, buildId: 27097349 }]) {
      for (const api of [{ getIconData }, require('@ba/unit-icons/data')]) {
        assert.throws(() => api.getIconData(name, 'outline', gameVersion), RangeError);
        assert.throws(() => api.getIconData({ name, gameVersion }), RangeError);
      }
      for (const api of [icons, common]) {
        assert.throws(() => renderToStaticMarkup(h(api[name], { gameVersion })), RangeError);
        assert.throws(() => renderToStaticMarkup(h(api.Icon, { name, gameVersion })), RangeError);
      }
    }
  }
});

test('matches keep the selected version across BA-Units records, text and rendering', async () => {
  const current = games.latestVersion;
  const early = { name: 'UsBookerIcon', gameVersion: '1.0.8.rc2' };
  assert.equal(games.resolveVersion('latest'), games.resolveVersion());
  assert.equal(searchIcons('').length, games.resolveVersion().iconCount);
  assert.equal(searchIcons('', { gameVersion: 'all' }).length, names.length);
  for (const api of [{ iconsFor, matchIcon }, require('@ba/unit-icons/match')]) {
    const game = api.iconsFor('1.1.0', { strategy: 'previous' });
    assert.deepEqual(game.get('units', 453), early);
    assert.deepEqual(game.match(early), early);
    assert.deepEqual(api.matchIcon(early), early);
    assert.deepEqual(api.matchIcon(early, '1.08'), early);
    assert.deepEqual(api.matchIcon({ ...early, gameVersion: '1.08' }), early);
    assert.throws(() => api.matchIcon(early, null), RangeError);
    assert.throws(() => api.iconsFor().match(early), RangeError);
    assert.throws(() => api.matchIcon(early, 'latest'), RangeError);
    assert.throws(() => api.matchIcon(early, games.resolveVersion('1.1.0')), RangeError);
    assert.deepEqual(api.iconsFor().match(early.name), { ...early, gameVersion: current });
    assert.deepEqual(game.match('US_BOOKER-Label'), early);
    assert.deepEqual(api.matchIcon('M10 布克'), { ...early, gameVersion: current });
    assert.deepEqual(api.matchIcon({ kind: 'units', id: 453 }, '1.08'), early);
    assert.equal(game.match('三角洲').name, 'UsDeltaForceIcon');
    assert.equal(game.search('M10')[0].name, early.name);
    assert.equal(game.match('UsBooker50MmIcon'), undefined);
    assert.equal(game.match(null), undefined);
    assert.equal(game.match('  '), undefined);
    assert.equal(api.matchIcon('WeaponTowM41AeroIcon'), undefined);
    assert.equal(api.matchIcon('WeaponTowM41AeroIcon', 27097349).gameVersion, '1.2.2.1.3.PTEVLD3');
    assert.throws(() => api.iconsFor('1.1.0', { strategy: 'exact' }), RangeError);
    const loadout = { version: '1.1.0.2', effectiveUnit: { id: 453 },
      options: [{ id: 1949, thumbnailOverride: 'US_BOOKER_50MM-Label' }] };
    assert.deepEqual(api.matchIcon(loadout), { name: 'UsBooker50MmIcon', gameVersion: '1.1.0.2' });
    assert.throws(() => game.match(loadout), RangeError);
    const ammo = { id: 147, hudMultiplier: 1, icon: { name: 'AmmoHellfire2Icon' } };
    assert.equal(api.matchIcon(ammo).name, 'AmmoAgm65HIcon');
    assert.deepEqual(api.iconsFor().get('ammunition', ammo), api.matchIcon(ammo));
  }
  assert.throws(() => getIconData(early, 'solid', 'latest'), RangeError);
  assert.equal(getIconData(early, 'solid', '1.08'), getIconData(early));
  await preloadIcon(early.name);
  assert.equal(renderToStaticMarkup(h(Icon, early)), renderToStaticMarkup(h(icons.UsBookerIcon, { gameVersion: early.gameVersion })));
});

test('historical JSON, React and both data builds agree for every reviewed revision', () => {
  const { drawings, copies } = require('@ba/unit-icons/data/history.json');
  const cjs = require('@ba/unit-icons/data');
  for (const [name, entries] of Object.entries(drawings)) {
    for (const { versions, variant, data } of entries) {
      const gameVersion = versions[0];
      assert.notDeepEqual(data.paths, getIconData(name, variant).paths, name);
      for (const version of versions) {
        assert.deepEqual(getIconData(name, variant, version), data);
        assert.deepEqual(cjs.getIconData(name, variant, version), data);
        assert.ok(getIconRevision(name, version).overrides.includes(variant));
        assert.equal(getIconData(name, 'outline', version).viewBox, getIconData(name, 'compact', version).viewBox,
          name + ' in ' + version);
      }
      const markup = renderToStaticMarkup(h(icons[name], { gameVersion, variant }));
      assert.deepEqual(markup.match(/<path [^/>]+/g), toSvg(data).match(/<path [^/>]+/g));
      if (variant === 'outline') assert.ok(markup.includes(`stroke-width="${data.strokeWidth}"`));
    }
  }
  for (const [name, source] of Object.entries(copies)) {
    for (const { variant, data, versions } of drawings[source] ?? []) {
      assert.deepEqual(getIconData(name, variant, versions[0]), { ...data, name });
    }
  }
});

test('every game binding resolves to one available component with its own asset key', () => {
  const { versions, groups } = require('@ba/unit-icons/versions.json');
  assert.deepEqual(games.versions, versions);
  const covered = new Set();
  for (const info of versions) {
    const { version, buildId, matches, iconCount } = info;
    assert.equal(games.resolveVersion(buildId), games.resolveVersion(version));
    const items = searchIcons('', { gameVersion: buildId });
    assert.equal(items.length, iconCount);
    const counts = {};
    const ids = new Set();
    for (const item of items) covered.add(item.name);
    for (const group of groups) {
      if (!group.versions.includes(version)) continue;
      for (const [kind, id, name, match] of group.bindings) {
        const key = kind + '/' + id;
        assert.ok(!ids.has(key), version + '/' + key);
        ids.add(key);
        assert.ok(games.isIconInVersion(name, version));
        assert.deepEqual(games.getVersionIcon(kind, id, version), { name, match, key: iconMetadata[name].key });
        counts[match] = (counts[match] ?? 0) + 1;
      }
    }
    assert.deepEqual(counts, matches);
  }
  assert.deepEqual(covered, new Set(names));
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

test('a standalone icon does not load the icon availability or binding indexes', async () => {
  const visited = new Set();
  async function inspect(mod) {
    if (visited.has(mod)) return;
    visited.add(mod);
    const code = await readFile(mod.filename, 'utf8');
    assert.doesNotMatch(code, /UsBookerIcon|WeaponTowM41AeroIcon/, mod.filename);
    for (const dependency of mod.children) {
      if (dependency.filename.startsWith(root)) await inspect(dependency);
    }
  }
  const root = require.cache[require.resolve('@ba/unit-icons')].path;
  const entry = require.resolve('@ba/unit-icons/icons/UiFuelIcon');
  require(entry);
  await inspect(require.cache[entry]);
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
  assert.equal(originals.length, 1473);
  assert.equal(names.length, 1814);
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

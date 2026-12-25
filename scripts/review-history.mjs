import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { artworkSources, copies, keys } from './assets.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const units = resolve(process.argv[2] ?? join(root, '../BA-Units'));
const images = join(units, 'raw/icons');
const output = join(root, 'review');
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const versions = read(join(root, 'metadata/versions.json'));
const history = read(join(root, 'metadata/history.json'));
const labels = read(join(root, 'metadata/icons.json'));
const archive = read(join(images, 'index.json'));
const { loadVersion } = await import(pathToFileURL(join(units, 'dist/esm/core.js')));
const sha = value => createHash('sha256').update(value).digest('hex');
const checked = new Set();
const rows = [];
const steps = [];
const counts = { units: 0, options: 0, bindings: 0 };
const primary = name => copies[name] ?? name;
const title = name => labels[name].zh.startsWith(labels[name].label) ? labels[name].zh : labels[name].label + ' · ' + labels[name].zh;
const types = { units: '单位', options: '选项', unitOverrides: '标识替换', weapons: '武器', ammunition: '弹药', countries: '国旗' };
const kinds = { labels: '单位', weapons: '武器', ammunition: '弹药', flags: '旗帜', interface: '界面', abilities: '技能', commands: '指令' };

function verify(file) {
  if (!file || checked.has(file)) return;
  assert.match(file, /^(png|ico)\/[0-9a-f]{2}\/[0-9a-f]{64}\.\1$/);
  assert.equal(sha(readFileSync(join(images, file))), file.slice(7, -4), file);
  checked.add(file);
}

function snapshot(raw, catalog) {
  const version = raw.version;
  const library = new Map(), bindings = new Map(), originals = new Map(), refs = new Map(), loadouts = new Map();
  const source = artworkSources(raw);
  for (const [key, asset] of Object.entries(raw.assets)) {
    verify(asset.file);
    verify(asset.original);
    originals.set(key, {
      label: asset.name, key, kind: asset.category, style: asset.variant, solid: asset.file,
      original: asset.original, path: asset.assetPath, size: [asset.width, asset.height].join('×'),
    });
  }
  const pictures = new Map();
  for (const [name, pair] of source) {
    const solid = originals.get(pair.solid), outline = originals.get(pair.outline);
    pictures.set(name, {
      name, label: title(name), key: keys[name], kind: kinds[solid.kind],
      solid: solid.solid, outline: outline?.solid, size: solid.size, lineSize: outline?.size,
      rawKey: pair.solid, lineKey: pair.outline,
    });
  }
  const records = history.groups.filter(g => g.versions.includes(version)).flatMap(g => g.records);
  assert.equal(records.length, pictures.size);
  for (const [name, solid, outline] of records) {
    const pic = pictures.get(name);
    assert.equal(pic.solid.slice(7, -4), solid);
    assert.equal(pic.outline?.slice(7, -4) ?? null, outline);
  }
  for (const group of versions.groups) {
    if (!group.versions.includes(version)) continue;
    for (const name of group.names) {
      const pic = pictures.get(primary(name));
      library.set(name, { ...pic, name, label: title(name), key: keys[primary(name)], kind: pic?.kind ?? '间接映射' });
    }
  }
  for (const group of versions.groups) {
    if (!group.versions.includes(version)) continue;
    for (const [table, id, name, method] of group.bindings) {
      const item = catalog[table === 'unitOverrides' ? 'options' : table][id];
      const picture = library.get(name);
      assert.ok(item && picture);
      const label = [item.name, item.label?.en, item.label?.zh].filter(Boolean).join(' · ');
      const ref = types[table] + ' ' + id;
      bindings.set(ref, { ...picture, label, method, kind: types[table], unit: item.unitId });
      const original = pictures.get(primary(name));
      if (original) (original.ids ??= []).push(ref);
      counts.bindings++;
    }
  }
  for (const [table, items] of Object.entries(raw.byId)) {
    for (const [id, fields] of Object.entries(items)) {
      for (const [field, assetKeys] of Object.entries(fields)) {
        const assets = assetKeys.map(key => originals.get(key));
        const row = catalog[table === 'ammunitions' ? 'ammunition' : table === 'modifications' ? 'slots' : table]?.[id];
        refs.set([table, id, field].join('/'), {
          label: row?.name, kind: table, key: assetKeys.join(' | '), solid: assets[0].solid,
          outline: assets.find(a => a.style === 'outline')?.solid, files: assets.map(a => a.solid),
        });
      }
    }
  }
  for (const issue of raw.unresolved) {
    refs.set([issue.table.toLowerCase(), issue.id, issue.field].join('/'), {
      label: issue.value, kind: issue.table.toLowerCase(), key: issue.value, method: issue.reason,
    });
  }
  for (const unit of Object.values(catalog.units)) {
    const base = catalog.getLoadout(unit.id);
    assert.equal(base.icon?.name, bindings.get('单位 ' + unit.id)?.name);
    counts.units++;
    const affectingSlots = new Set();
    for (const slot of unit.slotIds) {
      for (const id of catalog.slots[slot].optionIds) {
        const option = catalog.options[id];
        const selected = catalog.getLoadout(unit.id, [id]);
        if (option.thumbnailOverride || option.replaceUnitId) affectingSlots.add(slot);
        const method = option.thumbnailOverride ? '标识替换' : option.replaceUnitId ? '替换单位' : '基础单位';
        const selectedIcon = bindings.get(option.thumbnailOverride ? '标识替换 ' + id : '单位 ' + selected.effectiveUnit.id);
        assert.equal(selectedIcon?.name, selected.icon?.name);
        const ref = '单位 ' + unit.id + ' / 选项 ' + id;
        assert.ok(!loadouts.has(ref));
        loadouts.set(ref, {
          ...selectedIcon, label: [...new Set([unit.name, option.label.en, option.label.zh].filter(Boolean))].join(' · '),
          kind: option.thumbnailOverride ? '专属标识' : option.replaceUnitId ? '替换单位' : '基础标识',
          method, effective: selected.effectiveUnit.id, option: bindings.get('选项 ' + id)?.name,
        });
        counts.options++;
      }
    }
    assert.ok(affectingSlots.size <= 1, version + ' requires multi-slot comparison for ' + unit.id);
  }
  return { version, pictures, library, originals, refs, bindings, loadouts };
}

function changes(before, after, branch, lastSeen) {
  const from = before.version, to = after.version;
  steps.push({ from, to, branch });
  function diff(area, table, compare) {
    const a = before[table], b = after[table];
    for (const id of new Set([...a.keys(), ...b.keys()])) {
      const left = a.get(id), right = b.get(id);
      const action = !left ? '新增' : !right ? '移除' : compare(left, right);
      if (action) rows.push({ area, branch, from, to, id, action, kind: (right ?? left).kind, left, right });
    }
  }
  diff('组件', 'library', (l, r) =>
    copies[l.name] && (l.solid !== r.solid || l.outline !== r.outline) ? '复用变图' : null);
  diff('ID 绑定', 'bindings', (l, r) => l.name !== r.name ? '换图' : l.method !== r.method ? '匹配方式' : null);
  diff('实际配装', 'loadouts', (l, r) => {
    if (l.name !== r.name) return '换图';
    if (l.method !== r.method || l.effective !== r.effective) return '来源变化';
    if (l.solid !== r.solid || l.outline !== r.outline) return '同名变图';
  });
  diff('原表引用', 'refs', (l, r) => l.key !== r.key || l.method !== r.method ? '引用变化' : null);
  diff('原始资源', 'originals', (l, r) => l.solid !== r.solid || l.original !== r.original ? '文件变化' : null);
  for (const [name, right] of after.pictures) {
    const prev = lastSeen?.get(name);
    const left = before.pictures.get(name) ?? prev?.pic;
    if (lastSeen) lastSeen.set(name, { version: to, pic: right });
    if (!left) continue;
    const styles = ['solid', 'outline'].filter(s => left[s] !== right[s]);
    if (!styles.length) continue;
    const start = before.pictures.has(name) ? from : prev.version;
    rows.push({ area: '同键图稿', kind: right.kind, branch, from: start, to, id: name,
      action: start === from ? '文件变化' : '重现变图', styles, left, right });
  }
}

const snapshots = new Map();
for (const info of versions.versions) {
  const { version } = info;
  assert.match(version, /^\d+\.\d+\.\d+[\w.-]*$/);
  const content = readFileSync(join(images, version + '.json'), 'utf8').replaceAll('\r\n', '\n');
  assert.equal(sha(content), info.assetsSha256, version);
  assert.equal(sha(readFileSync(join(units, 'dist/data', version + '.json'))), info.dataSha256, version);
  const data = await loadVersion(version, { strategy: 'exact' });
  assert.equal(data.buildId, info.buildId);
  snapshots.set(version, snapshot(JSON.parse(content), data));
}
assert.equal(checked.size, archive.counts.png + archive.counts.ico);
const releases = archive.channels.public.map(v => snapshots.get(v));
const lastSeen = new Map([...releases[0].pictures].map(([name, pic]) => [name, { version: releases[0].version, pic }]));
for (let i = 1; i < releases.length; i++) changes(releases[i - 1], releases[i], '正式版', lastSeen);
for (const v of archive.channels.openbeta) {
  const base = v.replace(/\.\d+\.PTE.*$/i, '');
  assert.ok(snapshots.has(base), 'Unknown PTE baseline ' + v);
  changes(snapshots.get(base), snapshots.get(v), 'PTE');
}

const artwork = rows.filter(r => r.area === '同键图稿');
const pairs = artwork.flatMap(row => row.styles.filter(s => row.left[s] && row.right[s]).map(s => [row, s]));
const input = pairs.map(([r, s]) => [r.left[s], r.right[s], r.kind === '界面' ? 24 : 48]);
if (pairs.length) {
  const metrics = JSON.parse(execFileSync('python', [join(root, 'scripts/compare_pixels.py'), images], { input: JSON.stringify(input) }));
  for (const [i, [r, s]] of pairs.entries()) (r.pixels ??= {})[s] = metrics[i];
}
for (const row of artwork) {
  const changed = row.styles.filter(s => row.pixels?.[s]?.[0] >= 8);
  row.priority = changed.includes('solid') ? '默认图' : changed.length ? '仅线稿'
    : row.styles.some(s => !row.pixels?.[s]) ? '风格增删' : '微小差异';
}
for (const row of rows) {
  row.key = sha(JSON.stringify(row)).slice(0, 24);
}
assert.equal(new Set(rows.map(r => r.key)).size, rows.length);

mkdirSync(output, { recursive: true });
const write = (file, value) => writeFileSync(join(output, file), value);
const cell = value => {
  const str = Array.isArray(value) ? value.join(' | ') : String(value ?? '');
  return '"' + (/^[=+@-]/.test(str) ? "'" : '') + str.replaceAll('"', '""') + '"';
};
function csv(file, header, data) {
  write(file, '\uFEFF' + [header, ...data].map(row => row.map(cell).join(',')).join('\r\n') + '\r\n');
}
const columns = ['label', 'name', 'key', 'method', 'unit', 'effective', 'option', 'solid', 'outline', 'style', 'size', 'lineSize', 'ids', 'files', 'original', 'path', 'rawKey', 'lineKey'];
const titles = ['名称', '组件', '素材键', '匹配方式', '单位', '生效单位', '选项自身图标', '原图', '线稿', '原图类型', '尺寸', '线稿尺寸', '关联 ID', '全部原图', 'ICO', '原始路径', '默认图原始键', '线稿原始键'];
const header = ['审阅编号','类别','分支','前版','后版','变化','分类','对象','初筛','变动风格','默认差异像素 1×/2×','线稿差异像素 1×/2×',
  ...['前','后'].flatMap(p => titles.map(t => p + t))];
function values(r) {
  return [r.key,r.area,r.branch,r.from,r.to,r.action,r.kind,r.id,r.priority,r.styles,r.pixels?.solid,r.pixels?.outline,
    ...[r.left,r.right].flatMap(item => columns.map(k => item?.[k]))];
}
csv('changes.csv', header, rows.map(values));
csv('artwork.csv', header, artwork.map(values));
const bySource = Object.groupBy(artwork, r => r.id);
const priorities = ['默认图', '仅线稿', '风格增删', '微小差异'];
const score = group => priorities.findIndex(p => group.some(r => r.priority === p));
csv('redraw.csv', ['组件', '素材键', '名称', '初筛', '变化区间', '复用组件', '关联 ID', '审阅编号'],
  Object.values(bySource).sort((a, b) => score(a) - score(b)).map(group => {
    const { id, left } = group[0];
    const inherited = Object.keys(copies).filter(name => copies[name] === id);
    return [id, left.key, left.label, priorities[score(group)],
      group.map(r => r.from + ' → ' + r.to + ' ' + r.priority), inherited,
      [...new Set(group.flatMap(r => [...r.left.ids ?? [], ...r.right.ids ?? []]))], group.map(r => r.key)];
  }));
csv('loadouts.csv', header, rows.filter(r => r.area === '实际配装').map(values));
const switches = rows.filter(r => r.area === '实际配装' && r.action === '换图');
const pairsByName = Object.groupBy(switches, r => r.left.name + '/' + r.right.name);
csv('switches.csv', ['原组件','新组件','原素材','新素材','涉及次数','版本与配装'], Object.values(pairsByName).map(group => {
  const { left, right } = group[0];
  return [left.name,right.name,left.key,right.key,group.length,group.map(r => r.from + ' → ' + r.to + ' ' + r.id + ' ' + r.right.label)];
}));
const byIcon = new Map();
for (const row of rows) {
  for (const item of [row.left, row.right]) {
    if (!item?.name) continue;
    if (!byIcon.has(item.name)) byIcon.set(item.name, new Set());
    byIcon.get(item.name).add(row);
  }
}
csv('icons.csv', ['组件','素材键','名称','变化类型','出现变化的后版','初筛','引用次数'], [...byIcon].sort(([a],[b]) => a.localeCompare(b)).map(([name,set]) => {
  const list = [...set];
  return [name,keys[primary(name)],title(name),[...new Set(list.map(r=>r.area))],[...new Set(list.map(r=>r.to))],
    [...new Set(list.map(r=>r.priority).filter(Boolean))],set.size];
}));
const reviewed = Object.keys(read(join(root, 'history/reviews.json')));
const report = { counts, steps, rows, copies, reviewed, base: relative(output, images).replaceAll('\\', '/') + '/' };
write('index.html', readFileSync(join(root, 'scripts/review.html'), 'utf8')
  .replace('/*APP*/', () => readFileSync(join(root, 'scripts/review.js'), 'utf8'))
  .replace('/*DATA*/', () => JSON.stringify(report).replaceAll('<', '\\u003c')));
console.log({ ...counts, files: checked.size, icons: byIcon.size, steps: steps.length, events: rows.length,
  sources: new Set(artwork.map(r => r.id)).size, pairs: pairs.length });
for (const [name, list] of Object.entries(Object.groupBy(rows, r => r.area)))
  console.log(name, Object.fromEntries(Object.entries(Object.groupBy(list, r => r.action)).map(([action, a]) => [action,a.length])));
console.log(join(output, 'index.html'));

const $ = id => document.getElementById(id);
const { rows, steps, counts, base, copies, reviewed } = JSON.parse($('data').textContent);
const archive = new Set(reviewed);
const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const unique = items => [...new Set(items)];
const options = items => items.map(s => `<option>${esc(s)}</option>`).join('');
const actions = ['待检查', '重绘旧版', '重绘新版', '两版重绘', '保留现状', '核对映射'];
const sections = ['全部', '同键图稿', '实际配装', 'ID 绑定', '组件', '原表引用', '原始资源'];
const storage = 'ba.history.review.1';
const pageSize = 16;
const index = new Map(rows.map(r => [r.key, r]));
const marks = new Map();
let tab = '全部', page = 1, filtered = [];

function merge(records) {
  if (!Array.isArray(records)) throw Error();
  for (const entry of records) {
    if (!index.has(entry?.key) || !actions.includes(entry.status) || typeof entry.note !== 'string') continue;
    marks.set(entry.key, { status: entry.status, note: entry.note });
  }
}
function records() {
  return [...marks].map(([key, mark]) => {
    const { from, to, area, id, left, right } = index.get(key);
    const source = item => item && { name: item.name, key: item.key, solid: item.solid, outline: item.outline };
    return { key, ...mark, area, id, from, to, left: source(left), right: source(right) };
  });
}
function progress() {
  const done = [...marks.values()].filter(m => m.status !== actions[0]).length;
  $('progress').textContent = '已检查 ' + done + ' / ' + rows.length.toLocaleString('en-US');
}
function save() {
  progress();
  try { localStorage.setItem(storage, JSON.stringify([...marks].map(([key,m]) => ({ key, ...m })))); }
  catch { $('message').textContent = '无法写入浏览器存储，请导出标记。'; }
}

function priority(r) {
  if (r.area === '同键图稿') return { 默认图: 0, 仅线稿: 3, 风格增删: 4, 微小差异: 5 }[r.priority];
  if (r.area === '实际配装' && r.action === '换图') return 1;
  if (r.area === 'ID 绑定' && r.action === '换图') return 2;
  return sections.indexOf(r.area) + 5;
}
function choices(id, label, items) {
  $(id).innerHTML = '<option value="">' + label + '</option>' + options(unique(items));
}
function selectTab(area) {
  tab = area;
  const list = rows.filter(r => area === '全部' || r.area === area);
  choices('kind', '全部分类', list.map(r => r.kind));
  choices('action', '全部变化', list.flatMap(r => [r.priority, r.action]).filter(Boolean));
  $('tabs').querySelectorAll('button').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.tab === tab));
  filter();
}
function filter() {
  const terms = $('q').value.toLowerCase().trim().split(/\s+/);
  const status = $('status').value;
  filtered = rows.filter(r =>
    (tab === '全部' || r.area === tab) &&
    (!$('release').value || r.to === $('release').value) &&
    (!$('kind').value || r.kind === $('kind').value) &&
    (!$('action').value || [r.action, r.priority].includes($('action').value)) &&
    (!status || status === (marks.get(r.key)?.status ?? actions[0])) &&
    terms.every(s => r.terms.includes(s)));
  page = 1;
  render();
}

function link(path, label) {
  return path ? `<a href="${esc(base + path)}" target="_blank" rel="noopener">${esc(label)}</a>` : '';
}
function image(item, version, r) {
  const auto = r.priority === '仅线稿' || r.priority === '风格增删' || r.styles?.join() === 'outline'
    || item?.style === 'outline' || (r.left?.solid === r.right?.solid && r.left?.outline !== r.right?.outline);
  const style = $('style').value === 'auto' ? (auto ? 'outline' : 'solid') : $('style').value;
  const library = style.startsWith('svg');
  const variant = style === 'svg' ? 'solid' : style.slice(4);
  const source = variant === 'outline' ? item?.outline ?? item?.solid : item?.solid;
  const digest = source?.split('/').pop().slice(0, -4);
  const path = variant + '/' + (copies[item?.name] ?? item?.name) + '/' + digest + '.svg';
  const mapped = library && item?.name && (archive.has(path) ? '../history/' + path :
    '../dist/svg/' + (style === 'svg' ? '' : variant + '/') + item.name + '.svg');
  const direct = item?.style === 'outline' ? 'outline' : 'solid';
  const file = style === direct ? item?.solid : style === 'outline' ? item?.outline : null;
  const url = library ? mapped : file && base + file;
  const message = !item ? '该版没有此项' : library ? '无组件' : style === 'outline' ? '无线稿原图' : '无默认原图';
  const size = library && item?.name ? (archive.has(path) ? '版本专用手稿' : '共用手稿') : style === direct ? item?.size : item?.lineSize;
  const caption = item?.label || item?.name || '';
  return `<figure><div class="caption">${esc(version)}<small>${esc(library ? size : item?.method ?? size)}</small></div>
    ${url ? `<a class="art ${library ? 'svg' : ''}" href="${esc(url)}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(url)}" alt="${esc(caption)}"></a>`
      : `<div class="art empty">${message}</div>`}
    <figcaption><b>${esc(caption)}</b><small>${esc(item?.name || item?.key)}</small>
    ${item?.option ? `<small>选项图 · ${esc(item.option)}</small>` : ''}</figcaption></figure>`;
}
function evidence(item, version) {
  if (!item) return '';
  const details = [item.key, item.rawKey, item.lineKey, item.path, item.effective && '生效单位 ' + item.effective,
    item.unit && '所属单位 ' + item.unit, item.ids?.join('、')].filter(Boolean).map(esc).join(' · ');
  const urls = unique([item.solid, item.outline, ...item.files ?? [], item.original].filter(Boolean));
  return `<p><b>${esc(version)}</b>　${details}</p>` +
    urls.map(f => link(f, f.split('/').pop())).join('<br>');
}
function card(r) {
  const mark = marks.get(r.key);
  const title = r.area === '同键图稿' || r.area === '组件' ? (r.right || r.left).label : r.id;
  const info = r.area === '同键图稿' ? (r.right || r.left).key :
    r.action === '换图' && r.left.key === r.right.key ? r.kind + ' · 共用同一素材键' : r.kind;
  const metrics = ['solid','outline'].filter(s => r.styles?.includes(s)).map(s =>
    (s === 'solid' ? '默认' : '线稿') + ' ' + (r.pixels?.[s] ? r.pixels[s][0] + ' px' : '增删')).join(' · ');
  return `<article data-key="${r.key}" class="${r.kind === '界面' ? 'square ' : ''}${mark && mark.status !== actions[0] ? 'done' : ''}">
    <div class="meta"><b>${esc([r.area,r.priority,r.action].filter(Boolean).join(' / '))}</b><small>${esc(metrics || r.branch)}</small></div>
    <h2>${esc(title)}</h2><div class="tag">${esc(info)}</div>
    <div class="pair">${image(r.left,r.from,r)}${image(r.right,r.to,r)}</div>
    <details><summary>原图、文件摘要和绑定</summary>${evidence(r.left,r.from)}${evidence(r.right,r.to)}</details>
    <div class="decide"><select aria-label="审阅决定" class="status">${actions.map(a => `<option ${a === mark?.status ? 'selected' : ''}>${a}</option>`).join('')}</select>
    <input aria-label="备注" placeholder="备注或重绘要求" value="${esc(mark?.note)}"></div></article>`;
}
function render() {
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  page = Math.min(pages, Math.max(1,page));
  $('total').textContent = filtered.length.toLocaleString('en-US') + ' 条';
  $('none').hidden = !!filtered.length;
  $('cards').innerHTML = filtered.slice((page-1)*pageSize,page*pageSize).map(card).join('');
  document.querySelectorAll('.pag').forEach(el => {
    el.innerHTML = `<button data-page="-1" ${page===1?'disabled':''}>上一页</button>
      <input aria-label="页码" style="width:68px" type="number" min="1" max="${pages}" value="${page}"> / ${pages}
      <button data-page="1" ${page===pages?'disabled':''}>下一页</button>`;
  });
}
function go(n) {
  page = Math.trunc(n) || 1;
  render();
  window.scrollTo(0,0);
}
$('cards').oninput = e => {
  const el = e.target.closest('article');
  const status = el.querySelector('select').value;
  const note = el.querySelector('input').value;
  if (status === actions[0] && !note) marks.delete(el.dataset.key);
  else marks.set(el.dataset.key,{status,note});
  el.classList.toggle('done',status !== actions[0]);
  save();
};
$('export').onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:1, records:records()},null,2)], {type:'application/json'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'BA-icons-review.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('import').onclick = () => $('file').click();
$('file').onchange = async e => {
  try {
    const input = JSON.parse(await e.target.files[0].text());
    if (input.schemaVersion !== 1) throw Error();
    merge(input.records);
    $('message').textContent = '已合并标记，未匹配的记录已跳过。';
    save();
    filter();
  } catch { $('message').textContent = '无法导入，请选择本页导出的 JSON。'; }
  e.target.value = '';
};
$('reset').onclick = () => {
  for (const id of ['q','status','release']) $(id).value = '';
  selectTab('全部');
};
$('tabs').onclick = e => {
  const btn = e.target.closest('button');
  if (btn) selectTab(btn.dataset.tab);
};
document.querySelectorAll('.pag').forEach(el => {
  el.onclick = e => { if (e.target.dataset.page) go(page+Number(e.target.dataset.page)); };
  el.onchange = e => go(Number(e.target.value));
});
for (const id of ['q','status','release','kind','action']) $(id).oninput = filter;
$('size').onchange = e => document.documentElement.style.setProperty('--art',e.target.value+'px');
$('style').onchange = render;
try { merge(JSON.parse(localStorage.getItem(storage) || '[]')); } catch {}
$('coverage').textContent = `${steps.length} 组版本对照 · ${counts.units.toLocaleString('en-US')} 个单位记录 · ${counts.options.toLocaleString('en-US')} 个可选配装`;
$('tabs').innerHTML = sections.map(area => `<button data-tab="${area}">${area}<span>${area==='全部'?rows.length:rows.filter(r=>r.area===area).length}</span></button>`).join('');
choices('release','全部后版', steps.map(s => s.to));
choices('status','全部状态',actions);
const pin = ['UsBookerIcon','UsDeltaForceIcon','单位 453 / 选项 1949','单位 150 / 选项 1850'];
for(const row of rows) {
  row.terms = JSON.stringify(row).toLowerCase();
  if (row.terms.includes('booker')) row.terms += ' 布克';
  if (/delta[ _]?force/.test(row.terms)) row.terms += ' 三角洲';
  row.order = pin.includes(row.id) && (row.area === '实际配装' && row.action === '换图' || row.area === '同键图稿') ? pin.indexOf(row.id)-10 : priority(row);
}
rows.sort((a,b)=>a.order-b.order);
progress();
selectTab('全部');

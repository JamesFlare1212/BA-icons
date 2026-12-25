import { iconMetadata, searchIcons } from './metadata.js';
import { getIconVersions, latestVersion, resolveVersion, versions as gameVersions } from './game.js';
import { getIconRevision } from './history.js';
import { iconCanvases, resolveFrame } from './canvas.js';
import { version } from './version.js';
import { getIconData, iconVariants, toSvg } from './data.js';
import { categoryNames, teams, github, esc, mark, iconButton } from './ui.js';
import { documentation } from './docs.js';

const $ = id => document.getElementById(id);
const all = Object.values(iconMetadata);
const featured = [
  'RuSu57Icon', 'UsM1A2Icon', 'RuKa52Icon', 'UsPatriotPac2Icon',
  'WeaponInfM4A1Icon', 'Dlc4CrrcIcon', 'UsF22Icon', 'RuT90MIcon',
  'UsAh64ApacheIcon', 'UsRangersM240Icon', 'RuS400Icon', 'Dlc3ChaborzSpg9Icon',
  'UsTomahawkStrikeIcon', 'Dlc3BarsAntiMaterialIcon', 'UsOfficerEstIcon', 'UsHimarsIcon',
  'UsF35Icon', 'WeaponGau8AvengerIcon', 'AmmoJavelinIcon', 'UsOfficerUsmcIcon',
  'UiAbilityRadarIcon', 'UiFuelIcon', 'RuT14Icon', 'UsCh47Icon',
];
const order = new Map(featured.map((name, i) => [name, i]));
const pageSize = 48;
const compact = matchMedia('(max-width: 1120px)');
const narrow = matchMedia('(max-width: 760px)');
const sheet = $('sheet');
const storage = {
  read(key, fallback) {
    try { return localStorage.getItem('ba.' + key) || fallback; } catch { return fallback; }
  },
  save(key, value) {
    try { localStorage.setItem('ba.' + key, value); } catch {}
  },
};
let english = storage.read('lang', 'zh') === 'en';
const t = (zh, en) => english ? en : zh;
const label = item => english ? item.label : item.labelZh;
const title = item => item.width === 24 || item.category === 'flags' ? label(item) : item.label;
const favorites = new Set(storage.read('stars', '').split(',').filter(k => Object.hasOwn(iconMetadata, k)));
const categories = Object.keys(categoryNames);
const roles = new Map(all.map(item => [item.role, item]));
const familyCounts = new Map();
for (const item of all) {
  if (item.family) familyCounts.set(item.family, (familyCounts.get(item.family) || 0) + 1);
}
const familyNames = [...familyCounts.keys()].sort();
const libraryVersions = [...new Set(all.map(i => i.since))].sort().reverse();
const releases = [...gameVersions].reverse();
const inGame = item => !state.gameVersion || getIconVersions(item.name).includes(state.gameVersion);
const valid = (items, input) => items.includes(input) ? input : '';
const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || min));
const colors = ['#ffffff', '#ffb35c', '#89d7ff', '#69e5bd', '#ff8179', '#202935'];
let darkPreview = true;
let color = colors[1];
let codeMode = 'react';
let previewWidth = 144;
let canvas = '';
let tileWidth = 88;
let dialogContent;
let timer;
let results = [];
let state;

function route() {
  const url = new URL(location.href);
  const q = key => url.searchParams.get(key) || '';
  const icon = Object.hasOwn(iconMetadata, q('icon')) ? q('icon') : '';
  const family = q('family');
  let gameVersion = latestVersion;
  let versionError;
  if (q('gameVersion') === 'all') gameVersion = undefined;
  else if (q('gameVersion')) {
    const options = {
      strategy: q('strategy') || 'nearest',
      crossSeriesTieBreak: q('crossSeriesTieBreak') || undefined,
      sameSeriesOnly: q('sameSeriesOnly') || undefined,
    };
    try {
      if (options.sameSeriesOnly && !['true', 'false'].includes(options.sameSeriesOnly))
        throw new RangeError('Invalid sameSeriesOnly');
      const match = resolveVersion(q('gameVersion'), { ...options, sameSeriesOnly: options.sameSeriesOnly === 'true' });
      gameVersion = match.version;
      if (match.fallback) tell(t(
        `${match.requestedVersion} 未收录，已使用 ${gameVersion}`,
        `${match.requestedVersion} is unavailable. Using ${gameVersion}.`
      ));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      gameVersion = q('gameVersion');
      versionError = options;
    }
  } else if (icon) {
    const available = getIconVersions(icon);
    if (!available.includes(latestVersion)) gameVersion = available.at(-1) ?? latestVersion;
  }
  return {
    view: valid(['docs', 'stars'], q('view')) || 'library',
    query: q('q').slice(0, 150), category: valid(categories, q('category')),
    faction: valid(Object.keys(teams), q('faction')), role: roles.has(q('role')) ? q('role') : '',
    family: valid(familyNames, family), since: valid(libraryVersions, q('since')), gameVersion, versionError,
    shared: q('shared') === '1' ? '1' : '',
    variant: valid(iconVariants, q('variant')) || 'solid',
    sort: valid(['name', 'latest'], q('sort')),
    icon,
    page: Math.trunc(clamp(q('page'), 1, 1000)),
  };
}

function href(next) {
  const url = new URL(location.pathname, location.origin);
  for (const [key, value] of Object.entries(next)) {
    if (key === 'gameVersion' && !value) url.searchParams.set(key, 'all');
    if (!value || key === 'view' && value === 'library' || key === 'page' && value === 1 ||
        key === 'variant' && value === 'solid') continue;
    url.searchParams.set(key === 'query' ? 'q' : key, value);
  }
  return url.pathname + url.search;
}

function sync(push = false) {
  if (state.versionError) return;
  const target = href(state);
  if (target !== location.pathname + location.search)
    history[push ? 'pushState' : 'replaceState'](null, '', target);
}

function change(patch, push = false) {
  state = { ...state, icon: '', page: 1, ...patch };
  refresh();
  sync(push);
  if (!sheet.open) window.scrollTo(0, 0);
}

function tell(text) {
  const notice = $('notice');
  notice.textContent = text;
  notice.hidden = false;
  if (notice.showPopover && !notice.matches(':popover-open')) notice.showPopover();
  clearTimeout(timer);
  timer = setTimeout(() => { notice.hidePopover?.(); notice.hidden = true; }, 2200);
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    (sheet.open ? sheet : document.body).append(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    if (!ok) return tell(t('复制失败，请手动选择', 'Select the text to copy'));
  }
  tell(t('已复制', 'Copied'));
}

function header() {
  document.documentElement.lang = t('zh-CN', 'en');
  document.title = 'BA Icons · ' + (state.view === 'docs' ? t('文档', 'Docs') : t('断箭图标库', 'Broken Arrow icons'));
  const dark = document.documentElement.dataset.theme === 'dark';
  $('header').innerHTML = `<div class="top">
    <a class="brand" href="./"><img src="./${version}/mark.svg" alt="">BA Icons</a>
    <a class="version mono" href="${github}/tree/v${version}" target="_blank" rel="noopener">v${version}</a>
    <nav>${[['library',t('图标库','Icons')], ['stars',t('收藏','Favorites')], ['docs',t('文档','Docs')]].map(([key,text]) =>
      `<a href="${href({ view: key, variant: state.variant, gameVersion: state.gameVersion, ...state.versionError })}" ${state.view === key ? 'aria-current="page"' : ''}>${text}${key === 'stars' && favorites.size ? `<small>${favorites.size}</small>` : ''}</a>`).join('')}</nav>
    <div class="utilities">
      <button class="lang" data-action="lang">${t('EN','中文')}</button>
      ${iconButton('theme', dark ? t('浅色模式','Light mode') : t('深色模式','Dark mode'), dark ? 'sun' : 'moon')}
      <a class="repo" href="${github}" target="_blank" rel="noopener" aria-label="GitHub">GitHub ${mark('arrow',15)}</a>
    </div>
  </div>`;
}

function select(key, text, options, any = t('不限', 'Any')) {
  return `<label class="field"><span>${text}</span><select data-key="${key}">
    <option value="">${any}</option>
    ${options.map(([value,desc])=>`<option value="${esc(value)}" ${state[key] === value ? 'selected' : ''}>${esc(desc)}</option>`).join('')}
  </select></label>`;
}

function filters() {
  const items = all.filter(i => inGame(i) && (state.view !== 'stars' || favorites.has(i.name)));
  const filtered = items.filter(item => !state.category || state.category === item.category);
  const byRole = new Set(filtered.map(item => item.role));
  const byFamily = new Set(filtered.map(item => item.family));
  const types = [...roles].filter(([key]) => byRole.has(key) || key === state.role)
    .map(([key, item]) => [key, t(item.roleZh, item.roleLabel)])
    .sort((a,b)=>a[1].localeCompare(b[1], t('zh-CN', 'en')));
  const choices = releases.map(({ version }) =>
    [version, version === latestVersion ? version + t(' · 最新正式版',' · Latest') : version]);
  return `${select('gameVersion', t('游戏版本','Game version'), choices, t('全部版本','All versions'))}
    <div class="filter-title"><h2>${t('分类','Categories')}</h2></div>
    <div class="categories">
      ${['', ...categories].map(c => `<button data-category="${c}" aria-pressed="${state.category === c}">
        ${mark(c || 'all',17)}<span>${c ? t(...categoryNames[c]) : t('全部图标','All icons')}</span>
        <small>${items.filter(i => !c || i.category === c).length.toLocaleString('en-US')}</small>
      </button>`).join('')}
    </div>
    <div class="filter-title border"><h2>${t('筛选', 'Filters')}</h2>
      <button data-action="reset" class="reset">${mark('restart',13)}${t('重置','Reset')}</button></div>
    ${select('faction', t('阵营','Faction'), Object.entries(teams).map(([k,v])=>[k, t(...v)]))}
    ${select('role', t('兵种 / 类型','Role / type'), types)}
    ${select('family', t('型号系列','Family'), familyNames.filter(f=>byFamily.has(f) || f === state.family).map(f=>[f,f]))}
    ${select('since', t('图标库首次收录','Added in library'), libraryVersions.map(v=>[v,'v'+v]))}
    <label class="shared-filter"><input type="checkbox" data-shared ${state.shared?'checked':''}>${t('仅看 Solid 同形图标','Shared Solid art only')}</label>`;
}

function toolbar() {
  const heading = state.query ? t('搜索结果','Results') : state.category ? t(...categoryNames[state.category]) :
    state.view === 'stars' ? t('我的收藏','Favorites') : t('全部图标','All icons');
  return `<h1>${heading} <small aria-live="polite">${results.length.toLocaleString('en-US')}</small></h1>
    <div class="actions">
      <label class="density" title="${t('图标大小','Icon size')}">${mark('all', 14)}
        <input type="range" min="42" max="112" value="${tileWidth}" data-range="grid" aria-label="${t('图标大小','Icon size')}">
      </label>
      ${select('sort',t('排序','Sort'),[['name','A → Z'],['latest',t('最近收录','Newest')]], state.query ? t('相关度','Relevance') : t('推荐','Featured'))}
    </div>`;
}

function frame(item, width, preset) {
  return resolveFrame(item.width / item.height, { canvas: preset, width });
}

function image(item, width, color = 'currentColor', preset, variant = state.variant) {
  return toSvg(getIconData(item.name, variant, state.gameVersion), { width, canvas: preset, color });
}

function variants(item) {
  const descriptions = {
    solid: t('实心 · 原稿细节','Solid · detailed artwork'),
    outline: t('线框 · 圆角描边','Outline · rounded strokes'),
    compact: t('紧凑剪影 · 小尺寸优先','Compact · for small sizes'),
  };
  return `<div class="variant-options" role="group" aria-label="${t('图标风格','Icon style')}">
    ${iconVariants.map(key => `<button data-variant="${key}" aria-pressed="${key === state.variant}" title="${descriptions[key]}">
      ${item ? image(item, item.width, 'currentColor', undefined, key) : ''}${key[0].toUpperCase() + key.slice(1)}
    </button>`).join('')}
  </div>`;
}

function multicolor(item) {
  return item.category === 'flags' && state.variant === 'solid';
}

function star(item) {
  const saved = favorites.has(item.name);
  return iconButton('star', saved ? t('取消收藏','Remove favorite') : t('收藏图标','Add favorite'),
    'star', `data-name="${item.name}" aria-pressed="${saved}"`);
}

function grid() {
  const offset = (state.page-1)*pageSize;
  if (!results.length) {
    const empty = state.view === 'stars' && !favorites.size;
    return `<div class="empty">${mark(empty?'star':'search',36)}
      <h2>${empty?t('还没有收藏','No favorites yet'):t('未找到图标','No matching icons')}</h2>
      ${empty ? `<a class="button secondary" href="./">${t('浏览图标','Browse icons')}</a>` :
        `<button class="button secondary" data-action="reset">${t('清除搜索与筛选','Clear search and filters')}</button>`}
    </div>`;
  }
  return results.slice(offset,offset+pageSize).map(item => `<div class="tile" data-id="${item.name}">
    <button class="pick" data-action="select" data-name="${item.name}" aria-pressed="${item.name === state.icon}"
      title="${esc(label(item))} · ${item.name}">
      ${!state.category && (state.query || state.view === 'stars') ? `<span class="corner">${t(...categoryNames[item.category])}</span>` : ''}
      <span class="art ${item.width === 24 ? 'square' : ''}">${image(item,item.width*2)}</span>
      <span class="caption">${esc(title(item))}</span>
    </button>
    ${star(item)}
  </div>`).join('');
}

function pagination() {
  const count = Math.ceil(results.length / pageSize);
  if (count < 2) return '';
  const first = Math.max(1,Math.min(count-4,state.page-2));
  const pages = Array.from({length: Math.min(5,count)},(_,i)=>i+first);
  return iconButton('prev', t('上一页','Previous page'), 'prev', state.page===1?'disabled':'') +
    pages.map(i => `<button class="icon-btn" data-page="${i}" ${i===state.page?'aria-current="page"':''}>${i}</button>`).join('') +
    iconButton('next', t('下一页','Next page'), 'next', state.page===count?'disabled':'');
}


function snippet(item) {
  const tag = item.name;
  if (codeMode === 'svg') return image(item, previewWidth, color, canvas);
  if (codeMode === 'json') return JSON.stringify(getIconData(item.name, state.variant, state.gameVersion), null, 2);
  const props = [
    state.gameVersion && `gameVersion="${state.gameVersion}"`,
    state.variant !== 'solid' && `variant="${state.variant}"`,
    canvas && `canvas="${canvas}"`,
    previewWidth !== frame(item, undefined, canvas).width && `size={${previewWidth}}`,
    !multicolor(item) && `color="${color}"`,
  ].filter(Boolean).join(' ');
  if (codeMode === 'dynamic') return `import { Icon } from '@ba/unit-icons/dynamic';\n\n<Icon name="${tag}" ${props} />`;
  return `import ${tag} from '@ba/unit-icons/icons/${tag}';\n\n<${tag} ${props} />`;
}

function artworkStatus(item) {
  if (!state.gameVersion) return '';
  const revision = getIconRevision(item.name, state.gameVersion);
  const style = state.variant === 'outline' ? 'outline' : 'solid';
  const latest = getIconRevision(item.name, latestVersion);
  const text = revision?.overrides.includes(state.variant) ? t('版本专用手稿', 'Version-specific drawing')
    : !revision?.[style] ? t('共用手稿 · 无同版原图', 'Shared drawing · no source in build')
    : latest && revision[style] !== latest[style] ? t('共用手稿 · 原图与最新版不同', 'Shared drawing · source differs from latest')
    : t('共用手稿', 'Shared drawing');
  return `<dt>${t('游戏版本','Game version')}</dt><dd>${state.gameVersion}</dd>
    <dt>${t('当前图稿','Artwork')}</dt><dd>${text}</dd>`;
}

function releaseLink(v, target) {
  return `<a class="sibling release" href="${href({...target, gameVersion:v.version})}" ${v.version === state.gameVersion && !state.versionError ? 'aria-current="true"' : ''}>
    ${v.version}<small>Build ${v.buildId}</small>
  </a>`;
}

function versionLinks(item) {
  const available = getIconVersions(item.name);
  return `<details class="siblings"${inGame(item) ? '' : ' open'}>
    <summary>${t('适用游戏版本','Game versions')} · ${available.length}</summary>
    ${releases.filter(v => available.includes(v.version)).map(v => releaseLink(v, { icon:item.name, variant:state.variant })).join('')}
  </details>`;
}

function unavailableVersion() {
  const { versionError, gameVersion, ...target } = state;
  const item = iconMetadata[target.icon];
  const destination = item ? { icon:item.name, variant:state.variant } : target;
  const choices = item ? releases.filter(v => getIconVersions(item.name).includes(v.version)) : releases;
  const requested = `<code>${esc(gameVersion)}</code>`;
  const strategy = `<code>${esc(versionError.strategy)}</code>`;
  const tieBreak = versionError.crossSeriesTieBreak;
  return `<h1>${t('没有匹配的游戏版本','No matching game version')}</h1>
    <p role="status">${t(`无法按 ${strategy} 匹配 ${requested}。`, `Could not match ${requested} using ${strategy}.`)}
    ${item ? t(`请选择支持“${esc(label(item))}”的版本。`, `Choose a version that supports ${esc(label(item))}.`)
      : t('请选择一个可用版本。','Choose an available version.')}</p>
    ${tieBreak ? `<code>crossSeriesTieBreak=${esc(tieBreak)}</code>` : ''}
    ${versionError.sameSeriesOnly ? `<code>sameSeriesOnly=${esc(versionError.sameSeriesOnly)}</code>` : ''}
    ${['public', 'openbeta'].map(channel => {
      const builds = choices.filter(v => v.channel === channel);
      if (!builds.length) return '';
      return `<section><h2>${channel === 'public' ? t('正式版','Public builds') : t('公开测试版','Open beta')}</h2>
        ${builds.map(v => releaseLink(v, destination)).join('')}</section>`;
    }).join('')}`;
}

function inspector(item) {
  const heading = `<div class="detail-head"><div>
    <h2>${esc(label(item))}</h2>
    <div class="dim">${esc(t(item.roleZh, item.roleLabel))} · ${t(...categoryNames[item.category])}</div>
    </div><div class="actions">${star(item)}${iconButton('link',t('复制链接','Copy link'),'link')}
    ${compact.matches ? iconButton('close',t('关闭','Close'),'close') : ''}</div></div>`;
  if (!inGame(item)) {
    return `${heading}<p role="status">${t(
      `${state.gameVersion} 中无此图标，请选择下方版本。`,
      `Unavailable in ${state.gameVersion}. Choose a version below.`
    )}</p>${versionLinks(item)}`;
  }
  const multi = multicolor(item);
  const chips = [...new Set([item.family, ...item.aliases].filter(Boolean))].slice(0,5);
  const siblings = item.sameShape.filter(name => inGame(iconMetadata[name])).map(name => {
    const other = iconMetadata[name];
    return `<button class="sibling" data-search="${name}">${esc(other.label)} · ${t(...teams[other.faction])} ${mark('arrow',14)}</button>`;
  });
  return `${heading}
    <div class="preview" data-bg="${darkPreview?'dark':'light'}">
      ${iconButton('background',t('切换预览底色','Change background'),'contrast')}
      <div class="display">${image(item,previewWidth,color,canvas)}</div>
      <span class="dimensions mono"></span>
    </div>
    <div class="adjust">
      ${variants(item)}
      <div class="canvas-options" role="group" aria-label="${t('画布','Canvas')}">
        <button data-canvas="">${t('原始','Auto')}</button>
        ${Object.entries(iconCanvases).map(([id, ratio]) =>
          `<button data-canvas="${id}" title="${id} · ${ratio*24} × 24">${ratio}:1</button>`).join('')}
      </div>
      <label class="range"><span>${t('宽度','Width')}</span>
      <input type="range" min="12" max="240" step="2" data-range="preview" value="${previewWidth}">
      <output class="mono">${previewWidth}px</output></label>
      ${multi?'':`<div class="palette"><span>${t('颜色','Color')}</span><div class="colors">
        ${colors.map(c=>`<button style="--swatch:${c}" data-color="${c}" aria-label="${c}" aria-pressed="${color===c}"></button>`).join('')}
        <label class="custom" title="${t('自定义颜色','Custom color')}"><input type="color" value="${color}" aria-label="${t('自定义颜色','Custom color')}"></label>
      </div></div>`}
    </div>
    <button class="button primary download" data-action="download">${mark('download',17)}${t('下载 SVG','Download SVG')}</button>
    <div class="code-area">
      <div class="tabs">${Object.entries({ react: 'React', dynamic: t('动态','Dynamic'), svg: 'SVG', json: 'JSON' })
        .map(([k,text])=>`<button data-mode="${k}" aria-pressed="${codeMode===k}">${text}</button>`).join('')}
      ${iconButton('copy',t('复制代码','Copy code'),'copy')}</div>
      <pre tabindex="0"><code>${esc(snippet(item))}</code></pre>
    </div>
    <dl>
      ${artworkStatus(item)}
      <dt>${item.copyOf ? t('复用素材键','Reused asset') : t('素材键','Asset key')}</dt><dd class="mono">${esc(item.key)}</dd>
      <dt>${t('阵营','Faction')}</dt><dd>${t(...teams[item.faction])}</dd>
      <dt>${t('图标库首次收录','Added in library')}</dt><dd>v${item.since}</dd>
    </dl>
    ${chips.length?`<div class="tags">${chips.map(s=>`<button data-search="${esc(s)}">${esc(s)}</button>`).join('')}</div>`:''}
    ${versionLinks(item)}
    ${siblings.length ? `<details class="siblings">
      <summary>${t('其他同形图标','Same Solid artwork')} · ${siblings.length}</summary>
      ${siblings.join('')}
    </details>` : ''}`;
}

function updatePreview() {
  const item = iconMetadata[state.icon];
  if (!item) return;
  const panel = sheet.open && dialogContent === 'detail' ? sheet : $('inspector');
  if (!panel.querySelector('.display')) return;
  const display = panel.querySelector('.display');
  const { height } = frame(item, previewWidth, canvas);
  display.innerHTML = image(item, previewWidth, color, canvas);
  display.classList.toggle('framed', Boolean(canvas));
  display.style.minHeight = height + 44 + 'px';
  panel.querySelector('.dimensions').textContent = previewWidth + ' × ' + Number(height.toFixed(1));
  panel.querySelector('[data-range="preview"]').value = previewWidth;
  panel.querySelectorAll('[data-canvas]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.canvas===canvas));
  panel.querySelector('output').textContent = previewWidth + 'px';
  panel.querySelector('code').textContent = snippet(item);
  panel.querySelector('.preview').dataset.bg = darkPreview ? 'dark' : 'light';
  panel.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed', b.dataset.color === color));
  panel.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed', b.dataset.mode === codeMode));
  const input = panel.querySelector('input[type=color]');
  if (input) input.value = color;
}

function showSheet(kind) {
  dialogContent = kind;
  sheet.className = kind;
  sheet.setAttribute('aria-label',kind === 'detail' ? t('图标详情','Icon details') : t('筛选','Filters'));
  if (kind === 'detail') {
    sheet.innerHTML = inspector(iconMetadata[state.icon]);
  } else {
    const top = sheet.querySelector('.filter-body')?.scrollTop || 0;
    sheet.innerHTML = `<div class="filter-body">${iconButton('close',t('关闭','Close'),'close')}${filters()}</div>` +
      `<button data-action="close" class="button primary apply">${t('查看结果','Show results')} · ${results.length}</button>`;
    sheet.querySelector('.filter-body').scrollTop = top;
  }
  if (!sheet.open) sheet.showModal();
  if (kind === 'detail') updatePreview();
}

function renderDetail() {
  const item = iconMetadata[state.icon];
  const pane = $('inspector');
  if (!compact.matches) {
    pane.innerHTML = item ? inspector(item) : '';
    pane.hidden = !item;
    updatePreview();
  } else {
    pane.replaceChildren();
    if (item && (!sheet.open || dialogContent === 'detail')) showSheet('detail');
    else if (sheet.open && dialogContent === 'detail') sheet.close();
  }
}

function refresh() {
  if ($('q').value !== state.query) $('q').value = state.query;
  results = searchIcons(state.query, { ...state, gameVersion: state.gameVersion ?? 'all' });
  if (state.shared) results = results.filter(i=>i.sameShape.some(name=>inGame(iconMetadata[name])));
  if (state.view === 'stars') results = results.filter(i=>favorites.has(i.name));
  if (state.sort === 'name') results.sort((a,b)=>a.label.localeCompare(b.label,'en',{numeric:true}));
  else if (state.sort === 'latest') results.sort((a,b)=>b.since.localeCompare(a.since));
  else if (!state.query) results.sort((a,b)=>(order.get(a.name)??Infinity)-(order.get(b.name)??Infinity));
  const pages = Math.max(1,Math.ceil(results.length / pageSize));
  state.page = Math.min(state.page,pages);
  const index = results.findIndex(i=>i.name===state.icon);
  if (index>=0) state.page = Math.floor(index / pageSize)+1;
  else if (!state.icon) {
    state.icon = compact.matches ? '' : results[(state.page-1)*pageSize]?.name || '';
  }
  $('sidebar').innerHTML = narrow.matches ? '' : filters();
  if (sheet.open && dialogContent==='filters') showSheet('filters');
  const count = ['category','role','faction','family','since','shared'].filter(k=>state[k]).length
    + Number(state.gameVersion !== latestVersion);
  $('filter').innerHTML = mark('filter') + t('筛选','Filters') + (count ? ' · '+count : '');
  $('toolbar').innerHTML = toolbar();
  $('variants').innerHTML = variants();
  $('grid').style.setProperty('--size',tileWidth+'px');
  $('grid').innerHTML = grid();
  $('pagination').innerHTML = pagination();
  renderDetail();
}

function render() {
  header();
  const docs = state.view === 'docs';
  const unavailable = !docs && !!state.versionError;
  $('docs').hidden = !docs;
  $('library').hidden = docs || unavailable;
  $('version-error').hidden = !unavailable;
  if (unavailable) {
    $('version-error').innerHTML = unavailableVersion();
    return;
  }
  $('version-error').replaceChildren();
  if (docs) {
    $('docs').innerHTML = documentation(t,version,all.length);
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return;
  }
  $('magnifier').innerHTML = mark('search',21);
  $('q').placeholder = t('搜索型号、名称…', 'Search icons…');
  $('q').title = t('搜索型号、名称、组件名或素材键', 'Search by model, keyword, component or asset key');
  $('q').setAttribute('aria-label', t('搜索图标','Search icons'));
  $('q').maxLength = 150;
  $('pagination').setAttribute('aria-label',t('分页','Pages'));
  refresh();
}

function download(item) {
  const svg = image(item,previewWidth,color,canvas);
  const url = URL.createObjectURL(new Blob([svg], { type:'image/svg+xml;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  const suffix = state.gameVersion && state.gameVersion !== latestVersion ? '-' + state.gameVersion : '';
  a.download = item.name + suffix + (state.variant === 'solid' ? '' : '-' + state.variant) + '.svg';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}

function pick(name) {
  const previous = document.querySelector('.pick[aria-pressed=true]');
  if (previous) previous.setAttribute('aria-pressed','false');
  document.querySelector(`.pick[data-name="${name}"]`)?.setAttribute('aria-pressed','true');
  state.icon = name;
  renderDetail();
  sync(true);
  $('inspector').scrollTop = 0;
}

function saveStar(name) {
  if (favorites.has(name)) favorites.delete(name);
  else favorites.add(name);
  storage.save('stars',[...favorites].join(','));
  header();
  if (state.view === 'stars') {
    if (state.icon === name && !favorites.has(name)) state.icon = '';
    refresh();
    sync();
    return;
  }
  for (const b of document.querySelectorAll(`[data-action="star"][data-name="${name}"]`)) {
    const pressed = favorites.has(name);
    b.setAttribute('aria-pressed',pressed);
    b.title = pressed ? t('取消收藏','Remove favorite') : t('收藏图标','Add favorite');
    b.setAttribute('aria-label',b.title);
  }
}

function showPage(number) {
  change({page:number},true);
  $('grid').querySelector('.pick')?.focus({preventScroll:true});
}

document.addEventListener('click', event=>{
  const b=event.target.closest('button');
  if (!b) return;
  const d=b.dataset;
  if (d.category!==undefined) return change({category:d.category, role:'', family:''});
  if (d.variant) {
    if (state.variant === d.variant) return;
    const container = b.closest('#variants, #inspector, #sheet');
    state.variant = d.variant;
    header();
    refresh();
    sync();
    container.querySelector(`button[data-variant="${state.variant}"]`)?.focus({preventScroll:true});
    return;
  }
  if (d.canvas!==undefined) {
    canvas=d.canvas;
    previewWidth=frame(iconMetadata[state.icon], undefined, canvas).width;
    updatePreview();
    return;
  }
  if (d.mode) { codeMode=d.mode; updatePreview(); return; }
  if (d.color) { color=d.color; darkPreview=color!==colors.at(-1); updatePreview(); return; }
  if (d.page) return showPage(Number(d.page));
  if (d.search) {
    if (sheet.open) sheet.close();
    change({query:d.search,category:'',role:'',family:'',faction:'',since:'',shared:''},true);
    return;
  }
  switch (d.action) {
    case 'docs-copy': copy(b.closest('.example').querySelector('code').textContent); break;
    case 'theme': {
      const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
      document.documentElement.dataset.theme=theme;
      storage.save('theme',theme); header(); break;
    }
    case 'lang': english=!english; storage.save('lang',english?'en':'zh'); render(); break;
    case 'reset': change({query:'',category:'',role:'',family:'',since:'',faction:'',shared:'',sort:'',gameVersion:latestVersion}); header(); break;
    case 'prev': showPage(state.page-1); break;
    case 'next': showPage(state.page+1); break;
    case 'select': pick(d.name); break;
    case 'star': saveStar(d.name); break;
    case 'background': darkPreview=!darkPreview; updatePreview(); break;
    case 'link': copy(new URL(href({icon:state.icon,variant:state.variant,gameVersion:state.gameVersion}), location.origin).href); break;
    case 'download': download(iconMetadata[state.icon]); break;
    case 'copy': copy(snippet(iconMetadata[state.icon])); break;
    case 'close': sheet.close(); break;
  }
});

$('filter').onclick=()=>showSheet('filters');
$('q').addEventListener('input',e=>change({query:e.target.value}));
document.addEventListener('change',e=>{
  if(e.target.hasAttribute('data-shared')) return change({shared:e.target.checked?'1':''});
  const k=e.target.dataset.key;
  if (k === 'gameVersion') {
    change({ gameVersion: e.target.value || undefined, icon: state.icon }, true);
    header();
    return;
  }
  if (k) change({[k]:e.target.value});
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.dataset.range==='grid'){
    tileWidth=Number(el.value);
    $('grid').style.setProperty('--size',tileWidth+'px');
  }
  if(el.dataset.range==='preview'){previewWidth=Number(el.value);updatePreview();}
  if(el.type==='color'){color=el.value;updatePreview();}
});
document.addEventListener('keydown',e=>{
  if (e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!sheet.open&&!$('library').hidden&&!e.target.matches('input,select,textarea')){
    e.preventDefault();$('q').focus();$('q').select();
  }
});
sheet.addEventListener('click',e=>{
  if (e.target===sheet && !sheet.matches(':hover')) sheet.close();
});
sheet.addEventListener('close',()=>{
  if (sheet.open) return;
  if (dialogContent==='detail' && compact.matches) {
    state.icon='';
    document.querySelector('.pick[aria-pressed=true]')?.setAttribute('aria-pressed','false');
    sync();
  }
  sheet.replaceChildren();
});
function resize() {
  if ($('library').hidden) return;
  if (sheet.open) sheet.close();
  if (compact.matches) state.icon='';
  refresh();
}
compact.addEventListener('change',resize);
narrow.addEventListener('change',resize);
window.addEventListener('popstate',()=>{
  if (sheet.open) sheet.close();
  state=route();render();
});
state=route();
render();

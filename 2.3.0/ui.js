export const github = 'https://github.com/JamesFlare1212/BA-icons';
export const categoryNames = {
  units: ['单位与徽记', 'Units'],
  weapons: ['武器与挂架', 'Weapons'],
  ammo: ['弹药', 'Ammunition'],
  attributes: ['属性与指令', 'Attributes'],
  controls: ['界面控件', 'Controls'],
  flags: ['旗帜', 'Flags'],
};
export const teams = {
  us: ['美军及盟友', 'US & allies'], ru: ['俄军', 'Russia'],
  shared: ['双方共用', 'Shared'], neutral: ['其他 / 未指定', 'Unassigned'],
};
const symbols = {
  search: 'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0ZM15 15l6 6',
  star: 'M12 2.7 15 9l7 .8-5.1 4.9 1.4 7-6.3-3.5-6.3 3.5 1.4-7-5.1-4.9L9 9Z',
  copy: 'M9 9h12v12H9ZM5 15H3V3h12v2',
  download: 'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v1m0 18v1M2 12h1m18 0h1M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  moon: 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
  arrow: 'M6 18 18 6M8 6h10v10',
  link: 'M9 14.8 15 9m-4.5-2L13 4.5a4.6 4.6 0 0 1 6.5 6.5L17 13.5m-3.5 3.5L11 19.5A4.6 4.6 0 0 1 4.5 13L7 10.5',
  close: 'm5 5 14 14M5 19 19 5',
  all: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  units: 'm3 12 9-8 9 8v8l-9-8-9 8Z',
  weapons: 'm3 17 14-14h4v4L7 21ZM7 13l4 4m3-11 4 4',
  ammo: 'M8 18V9q0-4 4-7 4 3 4 7v9ZM8 21h8M8 10h8',
  attributes: 'm13 2-9 12h7l-1 8 10-13h-8Z',
  controls: 'M4 6h6m5 0h5M4 12h2m5 0h9M4 18h9m5 0h2M10 4h4v4h-4ZM6 10h4v4H6Zm7 6h4v4h-4Z',
  flags: 'M5 22V3m0 1q4-2 8 0t7 0v10q-4 2-7 0t-8 0',
  filter: 'M3 6h18M6 12h12m-9 6h6',
  prev: 'm14 6-6 6 6 6', next: 'm10 6 6 6-6 6',
  check: 'm4 13 5 5L20 6',
  restart: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  code: 'M8 7l-5 5 5 5m8-10 5 5-5 5m-3-13-2 16',
  contrast: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 3v18m3-17v16m3-13v10',
  up: 'm6 14 6-6 6 6',
};

export const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export function mark(name, size = 18) {
  return `<svg class="line" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[name]}"/></svg>`;
}

export function iconButton(action, label, symbol, options = '') {
  return `<button class="icon-btn" data-action="${action}" title="${esc(label)}" aria-label="${esc(label)}" ${options}>${mark(symbol)}</button>`;
}

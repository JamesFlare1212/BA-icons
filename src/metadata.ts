import type { IconCategory, IconName } from './catalog/index.js';
import { iconMetadata } from './catalog/descriptions.js';
import { sourceVersion, getIconVersions, type VersionSource, type VersionOptions } from './game.js';
import { validateVersionOptions } from './resolve.js';

export { iconMetadata };

export type Faction = 'us' | 'ru' | 'shared' | 'neutral';

export interface IconMetadata {
  readonly name: IconName;
  readonly key: string;
  readonly category: IconCategory;
  readonly label: string;
  readonly labelZh: string;
  readonly role: string;
  readonly roleLabel: string;
  readonly roleZh: string;
  readonly faction: Faction;
  readonly family?: string;
  readonly since: string;
  readonly aliases: readonly string[];
  readonly shape: IconName;
  readonly copyOf?: IconName;
  readonly sameShape: readonly IconName[];
  readonly tags: readonly string[];
  readonly width: 24 | 48;
  readonly height: 24;
}

export type IconFilters = Partial<Pick<IconMetadata,
  'category' | 'role' | 'faction' | 'family' | 'since'
>> & VersionOptions & { gameVersion?: VersionSource };

const factions = {
  us: ['美国', '美军', '美方', '美军及盟友', 'USA', 'United States', 'US & allies'],
  ru: ['俄罗斯', '俄军', '俄方', 'Russia'],
  shared: ['共用', '双方', '双方共用', 'shared'],
  neutral: ['通用', '未分类', 'neutral'],
};
const categories = {
  units: '单位', weapons: '武器', ammo: '弹药', attributes: '属性',
  controls: '控件', flags: '旗帜',
};

const similar: Record<string, string> = { 'а': 'a', 'с': 'c', 'т': 't', 'м': 'm' };

function normalize(value: string) {
  return value.normalize('NFKD').toLowerCase()
    .replaceAll('×', 'x')
    .replace(/[астм]/g, ch => similar[ch]!)
    .replace(/[^\p{L}\p{N}]/gu, '');
}

function buildIndex() {
  const entries = Object.values(iconMetadata).map(row => {
    const primary = [row.name, row.label, row.labelZh].map(normalize);
    if (!row.copyOf) primary.push(normalize(row.key));
    const keywords = [
      row.family || '', ...row.aliases, ...row.tags, row.category, categories[row.category],
      ...factions[row.faction],
    ].map(normalize);
    return { row, primary, keywords, aliases: row.aliases.map(normalize), role: [normalize(row.roleLabel), normalize(row.roleZh)] };
  });
  const assets = new Map<string, typeof entries>();
  for (const entry of entries) {
    const key = entry.row.key;
    if (!assets.has(key)) assets.set(key, []);
    assets.get(key)!.push(entry);
  }
  return { entries, assets };
}

let index: ReturnType<typeof buildIndex> | undefined;

export function searchIcons(query = '', filters: IconFilters = {}): IconMetadata[] {
  let version;
  if (filters.gameVersion === 'all') validateVersionOptions(filters);
  else version = sourceVersion(filters.gameVersion, filters);
  const { entries, assets } = index ??= buildIndex();
  query = query.trim();
  const label = query.toLowerCase();
  const text = normalize(query);
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  const hits: { row: IconMetadata; score: number }[] = [];
  for (const { row, primary, keywords, aliases, role } of assets.get(query) ?? entries) {
    if ((version && !getIconVersions(row.name).includes(version)) ||
        (filters.category && row.category !== filters.category) ||
        (filters.role && row.role !== filters.role) ||
        (filters.family && row.family !== filters.family) ||
        (filters.faction && row.faction !== filters.faction) ||
        (filters.since && row.since !== filters.since)) continue;

    let score = 0;
    if (text) {
      if (row.name === query || row.key === query) score = 0;
      else if (primary.includes(text)) score = row.label.toLowerCase() === label || row.labelZh.toLowerCase() === label ? 0.5 : 1;
      else if (role.includes(text)) score = 1.25;
      else if (aliases.includes(text)) score = 1.5;
      else if (primary.some(s => s.startsWith(text))) score = 2;
      else if (keywords.includes(text)) score = 3;
      else if (primary.some(s => s.includes(text))) score = 4;
      else if (keywords.some(s => s.includes(text))) score = 5;
      else if (words.length > 1 && words.every(w =>
        primary.some(s => s.includes(w)) || keywords.some(s => s.includes(w)))) {
        score = words.some(w => role.includes(w)) ? 6 : 7;
      } else continue;
    }
    hits.push({ row, score });
  }
  return hits.sort((a, b) => a.score - b.score).map(hit => hit.row);
}

import type { IconName } from './catalog/index.js';
import { groups, keys } from './catalog/bindings.js';
import { sourceVersion, type GameVersion, type IconMatch, type VersionOptions, type VersionSnapshot, type VersionSource } from './game.js';

export { getIconVersions, isIconInVersion, latestVersion, resolveVersion, versions } from './game.js';
export type * from './game.js';

export type IconKind = 'units' | 'weapons' | 'ammunition' | 'countries' | 'options' | 'unitOverrides';

export interface IconRef {
  readonly name: IconName;
  readonly key: string;
  readonly match: IconMatch;
}

interface Binding {
  versions: readonly GameVersion[];
  icon: IconRef;
}

const byKind = new Map<IconKind, Map<number, Binding[]>>();
const replacements = groups.filter(group => group.optionReplacements);
for (const { versions, bindings } of groups) {
  for (const [kind, id, name, match] of bindings) {
    if (!byKind.has(kind)) byKind.set(kind, new Map());
    const table = byKind.get(kind)!;
    if (!table.has(id)) table.set(id, []);
    table.get(id)!.push({ versions, icon: Object.freeze({ name, key: keys[name], match }) });
  }
}

export function getVersionIcon(kind: IconKind, id: number, source?: VersionSource, options?: VersionOptions): IconRef | undefined {
  const version = sourceVersion(source, options);
  return byKind.get(kind)?.get(id)?.find(row => row.versions.includes(version))?.icon;
}

export function getOptionIcon(id: number, source?: VersionSource, options?: VersionOptions): IconRef | undefined {
  const version = sourceVersion(source, options);
  const picture = getVersionIcon('options', id, version);
  if (picture?.match !== 'generic' || picture.name !== 'UiModificationIcon') return picture;
  const override = getVersionIcon('unitOverrides', id, version);
  if (override) return override;
  for (const group of replacements) {
    const unitId = group.optionReplacements?.[id];
    if (unitId !== undefined && group.versions.includes(version)) return getVersionIcon('units', unitId, version) ?? picture;
  }
  return picture;
}

export interface LoadoutSource extends VersionSnapshot {
  readonly effectiveUnit: { readonly id: number };
  readonly options: readonly { readonly id: number; readonly thumbnailOverride: string | null }[];
}

export function getLoadoutIcon(loadout: LoadoutSource): IconRef | undefined {
  for (let i = loadout.options.length - 1; i >= 0; i--) {
    const option = loadout.options[i]!;
    if (option.thumbnailOverride) return getVersionIcon('unitOverrides', option.id, loadout);
  }
  return getVersionIcon('units', loadout.effectiveUnit.id, loadout);
}

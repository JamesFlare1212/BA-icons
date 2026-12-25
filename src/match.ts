import type { IconName } from './catalog/index.js';
import { isIconInVersion, sourceVersion, type GameVersion, type VersionOptions, type VersionSource } from './game.js';
import { iconMetadata, searchIcons, type IconFilters } from './metadata.js';
import { selectionVersion } from './resolve.js';
import { getLoadoutIcon, getOptionIcon, getVersionIcon, type IconKind, type LoadoutSource } from './versions.js';

export interface IconSelection {
  readonly name: IconName;
  readonly gameVersion: GameVersion;
}

type NamedIcon = { readonly name: string };
type RowId = number | { readonly id: number };
type CatalogRow = { readonly id?: number; readonly icon: NamedIcon | null };
export type IconInput =
  | string
  | { readonly kind: IconKind; readonly id: number }
  | LoadoutSource
  | CatalogRow
  | IconSelection
  | NamedIcon
  | null
  | undefined;

function rowIcon(row: CatalogRow, version: GameVersion) {
  if (typeof row.id === 'number') {
    const kind = 'slotId' in row ? 'options'
      : 'magazineSize' in row ? 'weapons'
      : 'hudMultiplier' in row ? 'ammunition'
      : 'thumbnail' in row ? 'units'
      : 'flag' in row ? 'countries' : undefined;
    if (kind) return getVersionIcon(kind, row.id, version)?.name;
  }
  return row.icon?.name;
}

function select(input: IconInput, gameVersion: GameVersion): IconSelection | undefined {
  if (!input) return;
  let name: string | undefined;
  if (typeof input === 'string') {
    const text = input.trim();
    if (!/[\p{L}\p{N}]/u.test(text)) return;
    name = Object.hasOwn(iconMetadata, text) ? text : searchIcons(text, { gameVersion })[0]?.name;
  } else if ('effectiveUnit' in input) {
    if (sourceVersion(input) !== gameVersion) throw new RangeError('Loadout and icon versions differ');
    name = getLoadoutIcon(input)?.name;
  } else if ('kind' in input && 'id' in input) {
    name = getVersionIcon(input.kind, input.id, gameVersion)?.name;
  } else {
    name = 'icon' in input ? rowIcon(input, gameVersion) : input.name;
  }
  if (isIconInVersion(name, gameVersion)) return { name, gameVersion };
}

export function matchIcon(input: IconInput, source?: VersionSource, options?: VersionOptions) {
  if (input && typeof input === 'object') {
    if ('gameVersion' in input) return select(input, selectionVersion(input.gameVersion, source, options));
    if ('effectiveUnit' in input && source === undefined) source = input;
  }
  return select(input, sourceVersion(source, options));
}

export function iconsFor(source?: VersionSource, options?: VersionOptions) {
  const gameVersion = sourceVersion(source, options);
  return {
    gameVersion,
    match: (input: IconInput) => matchIcon(input, gameVersion),
    get: (kind: IconKind, row: RowId) =>
      select({ kind, id: typeof row === 'number' ? row : row.id }, gameVersion),
    option: (row: RowId | null | undefined) =>
      row == null ? undefined : select(getOptionIcon(typeof row === 'number' ? row : row.id, gameVersion), gameVersion),
    search: (query = '', filters?: Omit<IconFilters, 'gameVersion' | keyof VersionOptions>) =>
      searchIcons(query, { ...filters, gameVersion }),
  };
}

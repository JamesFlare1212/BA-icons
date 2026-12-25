import type { IconName } from './catalog/index.js';
import { groups, versions } from './catalog/releases.js';
import {
  resolveMatch, sourceVersion, type GameVersion, type VersionMatch, type VersionOptions, type VersionSelector,
  type VersionSource,
} from './resolve.js';

export { versions, sourceVersion };
export { latestVersion } from './resolve.js';
export type { GameVersion, VersionMatch, VersionOptions, VersionSelector, VersionSource, VersionStrategy } from './resolve.js';
export type IconMatch = 'asset' | 'model' | 'attribute' | 'weapon' | 'ammunition' | 'generic';

export interface VersionInfo {
  readonly version: GameVersion;
  readonly buildId: number;
  readonly manifestId: string;
  readonly channel: 'public' | 'openbeta';
  readonly releaseDate: string;
  readonly assetCount: number;
  readonly iconCount: number;
  readonly matches: Readonly<Partial<Record<IconMatch, number>>>;
  readonly unresolved: readonly {
    readonly table: string;
    readonly id: number;
    readonly field: string;
    readonly value: string;
    readonly reason: string;
    readonly source: string;
  }[];
  readonly dataSha256: string;
  readonly assetsSha256: string;
}

export type VersionResolution = VersionInfo & VersionMatch;

const exact = new Map<GameVersion, VersionResolution>();
for (const info of versions) {
  Object.freeze(info.matches);
  for (const issue of info.unresolved) Object.freeze(issue);
  Object.freeze(info.unresolved);
  Object.freeze(info);
  exact.set(info.version, Object.freeze({ ...info, ...resolveMatch(info.version) }));
}
Object.freeze(versions);

const availability = new Map<string, readonly GameVersion[]>();
for (const group of groups) {
  Object.freeze(group.versions);
  for (const name of group.names) availability.set(name, group.versions);
}

export function resolveVersion(selector?: VersionSelector, options?: VersionOptions): VersionResolution {
  const match = resolveMatch(selector, options);
  const info = exact.get(match.version)!;
  return match.fallback ? { ...info, ...match } : info;
}

export function getIconVersions(name: string): readonly GameVersion[] {
  return availability.get(name) ?? [];
}

export function isIconInVersion(name: unknown, source?: VersionSource, options?: VersionOptions): name is IconName {
  const version = sourceVersion(source, options);
  return typeof name === 'string' && getIconVersions(name).includes(version);
}

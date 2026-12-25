import type { IconName } from './catalog/index.js';
import { copies, groups, reviewed } from './catalog/history.js';
import { isIconInVersion, sourceVersion, type GameVersion, type VersionSource, type VersionOptions } from './game.js';
import type { IconVariant } from './renderer.js';

export interface IconRevision {
  readonly name: IconName;
  readonly sourceName: IconName;
  readonly version: GameVersion;
  readonly solid: string;
  readonly outline: string | null;
  readonly overrides: readonly IconVariant[];
}

const sources = new Map<IconName, { versions: readonly GameVersion[]; solid: string; outline: string | null }[]>();
for (const { versions, records } of groups) {
  for (const [name, solid, outline] of records) {
    if (!sources.has(name)) sources.set(name, []);
    sources.get(name)!.push({ versions, solid, outline });
  }
}

export function getIconRevision(name: string, source?: VersionSource, options?: VersionOptions): IconRevision | undefined {
  const version = sourceVersion(source, options);
  if (!isIconInVersion(name, version)) return;
  const sourceName = copies[name] ?? name;
  const entry = sources.get(sourceName)?.find(row => row.versions.includes(version));
  if (!entry) return;
  const { solid, outline } = entry;
  const overrides = reviewed[sourceName]?.filter(row => row.versions.includes(version)).map(row => row.variant) ?? [];
  return { name, sourceName, version, solid, outline, overrides };
}

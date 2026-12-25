import { aliases, builds, latestVersion, type GameVersion } from './catalog/selectors.js';

export { latestVersion, type GameVersion };
export type VersionSelector = string | number;
export type VersionSource = VersionSelector | { readonly version: string; readonly buildId?: number };
export type VersionStrategy = 'exact' | 'nearest' | 'previous';
export interface VersionOptions {
  readonly strategy?: VersionStrategy;
  readonly crossSeriesTieBreak?: 'newer' | 'older';
}

export interface VersionMatch {
  readonly version: GameVersion;
  readonly requestedVersion: string;
  readonly fallback: boolean;
  readonly sameSeries: boolean;
  readonly direction: 'exact' | 'older' | 'newer';
}

type BuildMatch = VersionMatch & { readonly buildId: number };

function parseVersion(value: string) {
  const match = /^(\d+\.\d+(?:\.\d+){0,3})(?:\.(p|rc\d+|pte(?:vld\d+|stage\d+_\d+)?))?$/i.exec(value);
  if (!match) return;
  const parts = match[1]!.split('.').map(Number);
  const suffix = match[2]?.toLowerCase() ?? '';
  const beta = suffix.startsWith('pte');
  if ((parts.length === 2 && suffix) || (parts.length === 5 && !beta)) return;
  const suffixNumbers = suffix.match(/\d+/g)?.map(Number) ?? [];
  if (![...parts, ...suffixNumbers].every(Number.isSafeInteger)) return;
  if (parts.length === 2) parts.push(Infinity);
  while (parts.length < 5) parts.push(0);
  parts.push(suffix.startsWith('rc') ? -1 : suffix === 'p' ? 1 : 0, ...suffixNumbers);
  return { channel: beta ? 'openbeta' : 'public', parts };
}

function compare(a: number[], b: number[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const left = a[i] ?? -1, right = b[i] ?? -1;
    if (left !== right) return left - right;
  }
  return 0;
}

function preferNext(target: number[], previous: number[], next: number[], tieBreak: 'newer' | 'older') {
  const index = next.findIndex((part, i) => part !== previous[i]);
  const value = target[index] ?? -1;
  const newerDistance = next[index]! - value;
  const olderDistance = value - (previous[index] ?? -1);
  if (newerDistance !== olderDistance) return newerDistance < olderDistance;
  return index < 2 && tieBreak === 'newer';
}

const candidates = builds.flatMap(info => {
  const key = parseVersion(info.version);
  return key ? [{ info, parts: key.parts }] : [];
}).sort((a, b) => compare(a.parts, b.parts));

const selectors = new Map<string, BuildMatch>();
for (const info of builds) {
  const exact: BuildMatch = {
    ...info, requestedVersion: info.version, fallback: false, sameSeries: true, direction: 'exact',
  };
  selectors.set(info.version, exact);
  selectors.set(String(info.buildId), exact);
}
for (const [alias, version] of Object.entries(aliases)) selectors.set(alias, selectors.get(version)!);
selectors.set('latest', selectors.get(latestVersion)!);

export function resolveMatch(
  selector: VersionSelector = 'latest',
  { strategy = 'nearest', crossSeriesTieBreak = 'newer' }: VersionOptions = {},
): BuildMatch {
  if (strategy !== 'exact' && strategy !== 'nearest' && strategy !== 'previous')
    throw new RangeError('Unknown version strategy: ' + strategy);
  if (crossSeriesTieBreak !== 'newer' && crossSeriesTieBreak !== 'older')
    throw new RangeError('Unknown cross-series tie break: ' + crossSeriesTieBreak);
  if (typeof selector !== 'string' && !Number.isSafeInteger(selector))
    throw new RangeError('Expected a version string or integer Steam build ID');
  const info = selectors.get(String(selector));
  if (info) return info;
  const target = strategy !== 'exact' && typeof selector === 'string' ? parseVersion(selector) : undefined;
  if (target) {
    let previous, next;
    for (const candidate of candidates) {
      if (candidate.info.channel !== target.channel) continue;
      if (compare(candidate.parts, target.parts) <= 0) previous = candidate;
      else {
        next = candidate;
        break;
      }
    }
    const useNext = strategy === 'nearest' && next &&
      (!previous || preferNext(target.parts, previous.parts, next.parts, crossSeriesTieBreak));
    const chosen = useNext ? next : previous;
    if (chosen) {
      return {
        ...chosen.info, requestedVersion: String(selector), fallback: true, direction: useNext ? 'newer' : 'older',
        sameSeries: chosen.parts[0] === target.parts[0] && chosen.parts[1] === target.parts[1],
      };
    }
  }
  throw new RangeError('Unknown Broken Arrow version or build: ' + String(selector));
}

export function sourceVersion(source?: VersionSource, options?: VersionOptions): GameVersion {
  if (!source || typeof source !== 'object') return resolveMatch(source, options).version;
  const info = selectors.get(source.version);
  if (!info || info.version !== source.version || (source.buildId !== undefined && info.buildId !== source.buildId))
    throw new RangeError('Unknown Broken Arrow snapshot: ' + source.version);
  return info.version;
}

export function selectionVersion(selected: GameVersion, requested?: VersionSource, options?: VersionOptions): GameVersion {
  const version = sourceVersion(selected, options);
  if (requested !== undefined && sourceVersion(requested, options) !== version)
    throw new RangeError('Icon selection and requested versions differ');
  return version;
}

import { iconData } from './catalog/variants/solid.js';
import { iconData as outline } from './catalog/variants/outline.js';
import { iconData as compact } from './catalog/variants/compact.js';
import type { IconName } from './catalog/index.js';
import type { IconData, IconVariant } from './renderer.js';
import { selectionVersion, sourceVersion, type VersionSource } from './resolve.js';
import type { IconSelection } from './match.js';
import { overrides } from './catalog/overrides.js';

export { iconData };
export { iconVariants, toSvg, type IconData, type IconPath, type IconVariant, type SvgOptions } from './renderer.js';

const drawings = { solid: iconData, outline, compact };

export function getIconData(name: IconName, variant?: IconVariant, gameVersion?: VersionSource): IconData;
export function getIconData(selection: IconSelection, variant?: IconVariant, gameVersion?: VersionSource): IconData;
export function getIconData(name: string, variant?: IconVariant, gameVersion?: VersionSource): IconData | undefined;
export function getIconData(input: string | IconSelection, variant: IconVariant = 'solid', gameVersion?: VersionSource): IconData | undefined {
  const name = typeof input === 'string' ? input : input?.name;
  if (typeof name !== 'string' || !Object.hasOwn(iconData, name) ||
      typeof variant !== 'string' || !Object.hasOwn(drawings, variant)) return undefined;
  const icon = name as IconName;
  const version = typeof input === 'string' ? sourceVersion(gameVersion) : selectionVersion(input.gameVersion, gameVersion);
  const previous = overrides[icon]?.(version, variant);
  return previous && previous.name !== icon ? { ...previous, name: icon } : previous ?? drawings[variant][icon];
}

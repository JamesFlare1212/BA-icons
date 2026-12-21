import { iconData } from './catalog/variants/solid.js';
import { iconData as outline } from './catalog/variants/outline.js';
import { iconData as compact } from './catalog/variants/compact.js';
import type { IconName } from './catalog/index.js';
import type { IconData, IconVariant } from './renderer.js';

export { iconData };
export { iconVariants, toSvg, type IconData, type IconPath, type IconVariant, type SvgOptions } from './renderer.js';

const drawings = { solid: iconData, outline, compact };

export function getIconData(name: IconName, variant?: IconVariant): IconData;
export function getIconData(name: string, variant?: IconVariant): IconData | undefined;
export function getIconData(name: string, variant: IconVariant = 'solid'): IconData | undefined {
  if (typeof name !== 'string' || !Object.hasOwn(iconData, name) ||
      typeof variant !== 'string' || !Object.hasOwn(drawings, variant)) return undefined;
  return drawings[variant][name as IconName];
}

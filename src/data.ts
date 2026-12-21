import { iconData } from './catalog/geometry.js';
import type { IconName } from './catalog/index.js';
import type { IconData } from './renderer.js';

export { iconData };
export { toSvg, type IconData, type IconPath, type SvgOptions } from './renderer.js';

export function getIconData(name: IconName): IconData;
export function getIconData(name: string): IconData | undefined;
export function getIconData(name: string): IconData | undefined {
  return typeof name === 'string' && Object.hasOwn(iconData, name) ? iconData[name as IconName] : undefined;
}

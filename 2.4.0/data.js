import { iconData } from './catalog/geometry.js';
export { iconData };
export { toSvg } from './renderer.js';
export function getIconData(name) {
    return typeof name === 'string' && Object.hasOwn(iconData, name) ? iconData[name] : undefined;
}

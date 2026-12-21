import { iconData } from './catalog/variants/solid.js';
import { iconData as outline } from './catalog/variants/outline.js';
import { iconData as compact } from './catalog/variants/compact.js';
export { iconData };
export { iconVariants, toSvg } from './renderer.js';
const drawings = { solid: iconData, outline, compact };
export function getIconData(name, variant = 'solid') {
    if (typeof name !== 'string' || !Object.hasOwn(iconData, name) ||
        typeof variant !== 'string' || !Object.hasOwn(drawings, variant))
        return undefined;
    return drawings[variant][name];
}

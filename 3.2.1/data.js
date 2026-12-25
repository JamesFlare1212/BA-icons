import { iconData } from './catalog/variants/solid.js';
import { iconData as outline } from './catalog/variants/outline.js';
import { iconData as compact } from './catalog/variants/compact.js';
import { selectionVersion, sourceVersion } from './resolve.js';
import { overrides } from './catalog/overrides.js';
export { iconData };
export { iconVariants, toSvg } from './renderer.js';
const drawings = { solid: iconData, outline, compact };
export function getIconData(input, variant = 'solid', gameVersion) {
    const name = typeof input === 'string' ? input : input?.name;
    if (typeof name !== 'string' || !Object.hasOwn(iconData, name) ||
        typeof variant !== 'string' || !Object.hasOwn(drawings, variant))
        return undefined;
    const icon = name;
    const version = typeof input === 'string' ? sourceVersion(gameVersion) : selectionVersion(input.gameVersion, gameVersion);
    const previous = overrides[icon]?.(version, variant);
    return previous && previous.name !== icon ? { ...previous, name: icon } : previous ?? drawings[variant][icon];
}

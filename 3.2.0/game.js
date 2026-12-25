import { groups, versions } from './catalog/releases.js';
import { resolveMatch, sourceVersion, } from './resolve.js';
export { versions, sourceVersion };
export { latestVersion } from './resolve.js';
const exact = new Map();
for (const info of versions) {
    Object.freeze(info.matches);
    for (const issue of info.unresolved)
        Object.freeze(issue);
    Object.freeze(info.unresolved);
    Object.freeze(info);
    exact.set(info.version, Object.freeze({ ...info, ...resolveMatch(info.version) }));
}
Object.freeze(versions);
const availability = new Map();
for (const group of groups) {
    Object.freeze(group.versions);
    for (const name of group.names)
        availability.set(name, group.versions);
}
export function resolveVersion(selector, options) {
    const match = resolveMatch(selector, options);
    const info = exact.get(match.version);
    return match.fallback ? { ...info, ...match } : info;
}
export function getIconVersions(name) {
    return availability.get(name) ?? [];
}
export function isIconInVersion(name, source, options) {
    const version = sourceVersion(source, options);
    return typeof name === 'string' && getIconVersions(name).includes(version);
}

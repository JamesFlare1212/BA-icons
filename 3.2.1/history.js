import { copies, groups, reviewed } from './catalog/history.js';
import { isIconInVersion, sourceVersion } from './game.js';
const sources = new Map();
for (const { versions, records } of groups) {
    for (const [name, solid, outline] of records) {
        if (!sources.has(name))
            sources.set(name, []);
        sources.get(name).push({ versions, solid, outline });
    }
}
export function getIconRevision(name, source, options) {
    const version = sourceVersion(source, options);
    if (!isIconInVersion(name, version))
        return;
    const sourceName = copies[name] ?? name;
    const entry = sources.get(sourceName)?.find(row => row.versions.includes(version));
    if (!entry)
        return;
    const { solid, outline } = entry;
    const overrides = reviewed[sourceName]?.filter(row => row.versions.includes(version)).map(row => row.variant) ?? [];
    return { name, sourceName, version, solid, outline, overrides };
}

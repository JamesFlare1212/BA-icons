import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

export const { names, copies } = JSON.parse(readFileSync(new URL('../icons.json', import.meta.url)));
export const keys = Object.fromEntries(Object.entries(names).map(([key, name]) => [name, key]));

export function assetName({ name, category, variant }) {
  if (variant === 'outline' && category === 'labels') return names['outline/' + name];
  if (variant !== 'default') return;
  switch (category) {
    case 'labels': return names[name] ?? names[name + '-Label'] ?? names[name + '-label'];
    case 'weapons': return names['weapons/' + name] ?? names['weapons/' + name + '-WeaponIcon'];
    case 'ammunition': return names['ammo/' + name];
    case 'flags': return names['flags/' + name];
    case 'interface': return names['chrome/' + name] ?? names['icons/' + name];
    case 'abilities':
    case 'commands': return names['icons/' + name];
  }
}

export function artworkSources(raw) {
  const result = new Map();
  function record(name, style, key) {
    if (!name) return;
    if (!result.has(name)) result.set(name, {});
    const pair = result.get(name);
    assert.ok(!pair[style] || raw.assets[pair[style]].file === raw.assets[key].file,
      raw.version + ' ambiguous ' + name + '/' + style);
    pair[style] = key;
  }
  for (const [key, item] of Object.entries(raw.assets)) {
    if (item.category === 'interface') {
      if (item.name === 'Optics' && item.width !== 128) continue;
      if (item.name === 'deployment' && !item.assetPath?.endsWith('/Special icons/deployment.png')) continue;
    }
    if (item.variant === 'outline' && ['labels', 'weapons', 'ammunition'].includes(item.category))
      record(assetName({ ...item, variant: 'default' }), 'outline', key);
    record(assetName(item), 'solid', key);
  }
  return result;
}

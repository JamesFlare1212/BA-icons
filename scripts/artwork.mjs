import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const artwork = join(root, 'artwork');
const { names } = JSON.parse(readFileSync(join(root, 'icons.json'), 'utf8'));
const shared = JSON.parse(readFileSync(join(artwork, 'shared.json'), 'utf8'));
const sourceKey = file => file.slice(0, -4).replace(/^thumbnails\//, '');

export function readArtwork() {
  const originals = new Set(readdirSync(artwork, { recursive: true })
    .filter(file => file.endsWith('.svg'))
    .map(file => file.replaceAll('\\', '/')));
  for (const [file, target] of Object.entries(shared)) {
    if (originals.has(file) || !originals.has(target) || !file.endsWith('.svg') ||
        file.split('/')[0] !== target.split('/')[0] || !names[sourceKey(file)]) {
      throw new Error(`Invalid shared artwork: ${file} → ${target}`);
    }
  }

  const files = [...originals, ...Object.keys(shared)].sort();
  if (files.length !== Object.keys(names).length) throw new Error('Artwork and names differ');
  return files.map(file => {
    const target = shared[file] ?? file;
    const key = sourceKey(file);
    const name = names[key];
    const shape = names[sourceKey(target)];
    const original = readFileSync(join(artwork, target), 'utf8').replaceAll('\r\n', '\n');
    if (!name || !shape || !original.includes(`data-icon="${shape}"`))
      throw new Error(`Mismatched icon name in ${file}`);
    const source = original.replace(`data-icon="${shape}"`, `data-icon="${name}"`);
    return { file, name, key, shape, source };
  });
}

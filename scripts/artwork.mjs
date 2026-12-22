import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const artwork = join(root, 'artwork');
const { names } = JSON.parse(readFileSync(join(root, 'icons.json'), 'utf8'));
const shared = JSON.parse(readFileSync(join(artwork, 'shared.json'), 'utf8'));
const sourceKey = file => file.slice(0, -4).replace(/^thumbnails\//, '');

export function verifyReview(file, review, ...sources) {
  if (!Array.isArray(review) || review.length !== sources.length + 2 ||
      review.some(value => typeof value !== 'string' || !value.trim()) ||
      review.at(-2) === review.at(-1) ||
      sources.some((source, i) => createHash('sha256').update(source).digest('hex') !== review[i]))
    throw new Error(`Missing or outdated two-round review for ${file}`);
}

export function readVariants(icons) {
  const dir = join(root, 'variants');
  const reviews = JSON.parse(readFileSync(join(dir, 'reviews.json'), 'utf8'));
  const styles = ['outline', 'compact'];
  for (const style of styles) {
    if (readdirSync(join(dir, style)).filter(f => f.endsWith('.svg')).length !== icons.length)
      throw new Error(`Unexpected number of ${style} icons`);
  }
  if (Object.keys(reviews).length !== icons.length) throw new Error('Variant review count differs');

  const unique = new Set();
  const result = {};
  for (const { name, path } of icons) {
    const sources = [];
    result[name] = {};
    for (const variant of styles) {
      const file = join(dir, variant, name + '.svg');
      const source = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
      const box = /viewBox="(-?\d+ -?\d+ [1-9]\d* [1-9]\d*)"/.exec(source)?.[1];
      if (!box || !box.split(' ').every(n => Number.isSafeInteger(Number(n))) ||
          (result[name].viewBox && result[name].viewBox !== box))
        throw new Error(`Invalid or inconsistent variant viewBox for ${name}`);
      result[name].viewBox = box;
      let paint = 'fill="currentColor" fill-rule="evenodd"';
      if (variant === 'outline') {
        const strokeWidth = Number(/stroke-width="(\d+(?:\.\d+)?)"/.exec(source)?.[1]);
        if (!Number.isFinite(strokeWidth) || strokeWidth <= 0)
          throw new Error(`Invalid outline stroke width for ${name}`);
        result[name].strokeWidth = strokeWidth;
        paint = `fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"`;
      }
      const frame = `<svg xmlns="http://www.w3.org/2000/svg" data-icon="${name}" viewBox="${box}" ${paint}>`;
      const drawing = source.split('\n')[1];
      const d = /^  <path d="(M[0-9MLCQSTHVZAmlcqsthvza., +\-]+)"\/>$/.exec(drawing)?.[1];
      if (!d || source !== `${frame}\n${drawing}\n</svg>\n` ||
          (variant === 'compact' && d.split(/(?=[Mm])/).some(part => !/[Zz]\s*$/.test(part))))
        throw new Error(`Invalid ${variant} artwork for ${name}`);
      const tokens = d.match(/[a-z]|[+-]?(?:\d*\.\d+|\d+)/gi).join(' ');
      if (unique.has(tokens) || path === d) throw new Error(`Repeated ${variant} artwork for ${name}`);
      unique.add(tokens);
      sources.push(source);
      result[name][variant] = d;
    }
    verifyReview(name, reviews[name], ...sources);
  }
  return result;
}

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

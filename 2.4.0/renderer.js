import { resolveFrame } from './canvas.js';
const escape = (value) => String(value).replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export function toSvg(data, options = {}) {
    const frame = resolveFrame(data.width === 24 ? 1 : 2, options);
    const { color = 'currentColor', title } = options;
    const size = frame.height === undefined
        ? `style="aspect-ratio:${frame.aspectRatio}"`
        : `height="${escape(frame.height)}"`;
    const heading = title ? `role="img"><title>${escape(title)}</title>` : 'aria-hidden="true">';
    const paths = data.paths.map(({ d, fill }) => `<path d="${escape(d)}"${fill ? ` fill="${escape(fill)}"` : ''}/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${escape(frame.width)}" ${size} viewBox="${escape(data.viewBox)}" fill="${escape(color)}" fill-rule="evenodd" data-icon="${escape(data.name)}" ${heading}${paths}</svg>`;
}

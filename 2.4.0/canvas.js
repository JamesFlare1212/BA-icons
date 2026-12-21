export const iconCanvases = {
    square: 1,
    standard: 2,
    wide: 3,
    'extra-wide': 4,
};
export function resolveFrame(defaultRatio, options = {}) {
    const { canvas, size } = options;
    const ratio = canvas && Object.hasOwn(iconCanvases, canvas) ? iconCanvases[canvas] : defaultRatio;
    const width = options.width ?? size ?? 24 * ratio;
    const height = options.height ?? (typeof width === 'number' ? width / ratio : undefined);
    return { width, height, aspectRatio: `${ratio} / 1` };
}

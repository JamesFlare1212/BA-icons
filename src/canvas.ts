export const iconCanvases = {
  square: 1,
  standard: 2,
  wide: 3,
  'extra-wide': 4,
} as const;

export type IconCanvas = keyof typeof iconCanvases;

export interface FrameOptions {
  canvas?: IconCanvas;
  size?: number | string;
  width?: number | string;
  height?: number | string;
}

export function resolveFrame(defaultRatio: 1 | 2, options: FrameOptions = {}) {
  const { canvas, size } = options;
  const ratio = canvas && Object.hasOwn(iconCanvases, canvas) ? iconCanvases[canvas] : defaultRatio;
  const width = options.width ?? size ?? 24 * ratio;
  const height = options.height ?? (typeof width === 'number' ? width / ratio : undefined);
  return { width, height, aspectRatio: `${ratio} / 1` };
}

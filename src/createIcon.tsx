import {
  forwardRef,
  useId,
  type CSSProperties,
  type ForwardRefExoticComponent,
  type RefAttributes,
  type SVGProps,
} from 'react';
import { resolveFrame, type FrameOptions } from './canvas.js';
import type { IconData, IconVariant } from './renderer.js';
import { sourceVersion, type GameVersion, type VersionSource } from './resolve.js';

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'children' | 'ref'> & FrameOptions & {
  /** Localized accessible title. Unlabelled icons are decorative. */
  title?: string;
  variant?: IconVariant;
  gameVersion?: VersionSource;
};
export type IconComponent = ForwardRefExoticComponent<
  IconProps & RefAttributes<SVGSVGElement>
>;

export function iconFrame(ratio: 1 | 2, { style, ...options }: IconProps) {
  const { width, height, aspectRatio } = resolveFrame(ratio, options);
  const frameStyle: CSSProperties = { aspectRatio, ...style };
  return { width, height, style: frameStyle };
}

export function createIcon(
  name: string,
  viewBox: string,
  path: string | readonly (readonly [fill: string, d: string])[],
  ratio: 1 | 2 = 2,
  alternatives?: Readonly<{ outline: string; compact: string; viewBox?: string; strokeWidth?: number }>,
  historical?: (version: GameVersion, variant: IconVariant) => IconData | undefined,
): IconComponent {
  const Icon = forwardRef<SVGSVGElement, IconProps>(function Glyph(
    { canvas, size, width, height, title, color = 'currentColor', variant, gameVersion, style, ...props },
    ref,
  ) {
    const id = useId();
    const labelled = !!(props['aria-label'] || props['aria-labelledby']);
    const hidden = props['aria-hidden'] === true || props['aria-hidden'] === 'true';
    const selected = alternatives && (variant === 'outline' || variant === 'compact') ? variant : undefined;
    const version = gameVersion === undefined ? undefined : sourceVersion(gameVersion);
    const previous = version === undefined ? undefined : historical?.(version, selected ?? 'solid');
    const drawing = selected && alternatives ? alternatives[selected] : path;
    const outline = selected === 'outline';
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        ref={ref}
        viewBox={previous?.viewBox ?? (selected ? alternatives?.viewBox ?? `0 0 ${ratio * 24} 24` : viewBox)}
        preserveAspectRatio="xMidYMid meet"
        {...iconFrame(ratio, { canvas, size, width, height, style })}
        color={color}
        fill={outline ? 'none' : 'currentColor'}
        fillRule={outline ? undefined : 'evenodd'}
        stroke={outline ? 'currentColor' : undefined}
        strokeWidth={outline ? previous?.strokeWidth ?? alternatives?.strokeWidth ?? 1.5 : undefined}
        strokeLinecap={outline ? 'round' : undefined}
        strokeLinejoin={outline ? 'round' : undefined}
        focusable="false"
        data-icon={name}
        data-variant={selected}
        role={!hidden && (title || labelled) ? 'img' : undefined}
        aria-hidden={!title && !labelled ? true : undefined}
        aria-labelledby={title && !labelled && !hidden ? id : undefined}
        {...props}
      >
        {title && <title id={id}>{title}</title>}
        {previous ? previous.paths.map(({ d, fill }, index) => <path key={index} d={d} fill={fill} />) : typeof drawing === 'string' ? (
          <path d={drawing} />
        ) : (
          drawing.map(([fill, d], index) => <path key={index} d={d} fill={fill} />)
        )}
      </svg>
    );
  });
  Icon.displayName = name;
  return Icon;
}

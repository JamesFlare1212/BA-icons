import {
  forwardRef,
  useId,
  type ForwardRefExoticComponent,
  type RefAttributes,
  type SVGProps,
} from 'react';

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'children' | 'ref'> & {
  /** Icon width. Defaults to 24 for square icons and 48 for wide icons. */
  size?: number | string;
  /** Localized accessible title. Unlabelled icons are decorative. */
  title?: string;
};
export type IconComponent = ForwardRefExoticComponent<
  IconProps & RefAttributes<SVGSVGElement>
>;

export function iconFrame(
  ratio: 1 | 2,
  {
    size = 24 * ratio,
    width = size,
    height = typeof width === 'number' ? width / ratio : undefined,
    style,
  }: IconProps,
) {
  return { width, height, style: { aspectRatio: `${ratio} / 1`, ...style } };
}

export function createIcon(
  name: string,
  viewBox: string,
  path: string | readonly (readonly [fill: string, d: string])[],
  ratio: 1 | 2 = 2,
): IconComponent {
  const Icon = forwardRef<SVGSVGElement, IconProps>(function Glyph(
    { size, width, height, title, color = 'currentColor', style, ...props },
    ref,
  ) {
    const id = useId();
    const labelled = !!(props['aria-label'] || props['aria-labelledby']);
    const hidden = props['aria-hidden'] === true || props['aria-hidden'] === 'true';
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        ref={ref}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        {...iconFrame(ratio, { size, width, height, style })}
        color={color}
        fill="currentColor"
        fillRule="evenodd"
        focusable="false"
        data-icon={name}
        role={!hidden && (title || labelled) ? 'img' : undefined}
        aria-hidden={!title && !labelled ? true : undefined}
        aria-labelledby={title && !labelled && !hidden ? id : undefined}
        {...props}
      >
        {title && <title id={id}>{title}</title>}
        {typeof path === 'string' ? (
          <path d={path} />
        ) : (
          path.map(([fill, d], index) => <path key={index} d={d} fill={fill} />)
        )}
      </svg>
    );
  });
  Icon.displayName = name;
  return Icon;
}

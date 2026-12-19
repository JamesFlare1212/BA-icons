import {
  forwardRef,
  useId,
  type ForwardRefExoticComponent,
  type RefAttributes,
  type SVGProps,
} from 'react';

export type UnitIconProps = Omit<SVGProps<SVGSVGElement>, 'children' | 'ref'> & {
  /** Icon width. When height is omitted the viewport is 2:1. */
  size?: number | string;
  /** Localized accessible title. Unlabelled icons are decorative. */
  title?: string;
};
export type UnitIconComponent = ForwardRefExoticComponent<
  UnitIconProps & RefAttributes<SVGSVGElement>
>;

/** Create a ref-forwarding, single-color icon from a trusted SVG path. */
export function createUnitIcon(name: string, viewBox: string, path: string): UnitIconComponent {
  const Icon = forwardRef<SVGSVGElement, UnitIconProps>(function UnitGlyph(
    {
      size = 48,
      width = size,
      height = typeof width === 'number' ? width / 2 : undefined,
      title,
      color = 'currentColor',
      style,
      ...props
    },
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
        width={width}
        height={height}
        color={color}
        fill="currentColor"
        fillRule="evenodd"
        style={{ aspectRatio: '2 / 1', ...style }}
        focusable="false"
        data-icon={name}
        role={!hidden && (title || labelled) ? 'img' : undefined}
        aria-hidden={!title && !labelled ? true : undefined}
        aria-labelledby={title && !labelled && !hidden ? id : undefined}
        {...props}
      >
        {title && <title id={id}>{title}</title>}
        <path d={path} />
      </svg>
    );
  });
  Icon.displayName = name;
  return Icon;
}

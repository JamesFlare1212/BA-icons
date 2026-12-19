'use client';

import { forwardRef, lazy, Suspense, type LazyExoticComponent, type ReactNode } from 'react';
import type { UnitIconComponent, UnitIconProps } from './createUnitIcon.js';
import { batches, batchFor, type UnitIconName } from './generated/batches.js';

export type { UnitIconName, UnitIconProps };
export type DynamicUnitIconProps = Omit<UnitIconProps, 'name'> & {
  name: UnitIconName;
  /** Overrides the same-size SVG placeholder while the chunk is loading. */
  fallback?: ReactNode;
};

const lazyIcons = new Map<UnitIconName, LazyExoticComponent<UnitIconComponent>>();
const ready = new Map<UnitIconName, UnitIconComponent>();

/** Narrow a string from an API or the icon manifest before rendering it. */
export function isUnitIconName(name: unknown): name is UnitIconName {
  return typeof name === 'string' && Object.hasOwn(batchFor, name);
}

/** Warm one local chunk. A subsequent render can use it synchronously. */
export async function preloadUnitIcon(name: UnitIconName): Promise<UnitIconComponent> {
  if (!isUnitIconName(name)) throw new TypeError('Unknown unit icon');
  const existing = ready.get(name);
  if (existing) return existing;
  const batch = await batches[batchFor[name]]();
  for (const [key, glyph] of Object.entries(batch)) {
    if (isUnitIconName(key)) ready.set(key, glyph);
  }
  return ready.get(name)!;
}

function lazyGlyph(name: UnitIconName) {
  let icon = lazyIcons.get(name);
  if (!icon) {
    icon = lazy(async () => ({ default: await preloadUnitIcon(name) }));
    lazyIcons.set(name, icon);
  }
  return icon;
}

/** Load an icon by its exported component name, without a full registry. */
export const UnitIcon = forwardRef<SVGSVGElement, DynamicUnitIconProps>(function UnitIcon(
  {
    name,
    size = 48,
    width = size,
    height = typeof width === 'number' ? width / 2 : undefined,
    style,
    fallback,
    ...props
  },
  ref,
) {
  const slot =
    fallback === undefined ? (
      <svg
        {...props}
        width={width}
        height={height}
        style={{ aspectRatio: '2 / 1', ...style }}
        focusable="false"
        aria-hidden="true"
        data-pending-icon={name}
      />
    ) : (
      fallback
    );
  if (!isUnitIconName(name)) return <>{slot}</>;
  const Glyph = ready.get(name) ?? lazyGlyph(name);
  return (
    <Suspense fallback={slot}>
      <Glyph ref={ref} width={width} height={height} style={style} {...props} />
    </Suspense>
  );
});
UnitIcon.displayName = 'UnitIcon';

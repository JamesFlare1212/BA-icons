'use client';

import { forwardRef, lazy, Suspense, type LazyExoticComponent, type ReactNode } from 'react';
import { iconFrame, type IconComponent, type IconProps } from './createIcon.js';
import { sourceVersion } from './resolve.js';
import type { IconName } from './catalog/index.js';
import { batches, batchFor, squareBatches } from './catalog/loaders.js';

export type { IconName, IconName as UnitIconName, IconProps, IconProps as UnitIconProps };
export type { IconVariant } from './renderer.js';
export type DynamicIconProps = Omit<IconProps, 'name'> & {
  name: IconName;
  fallback?: ReactNode;
};

const lazyIcons = new Map<IconName, LazyExoticComponent<IconComponent>>();
const ready = new Map<IconName, IconComponent>();

export function isIconName(name: unknown): name is IconName {
  return typeof name === 'string' && Object.hasOwn(batchFor, name);
}

export async function preloadIcon(name: IconName): Promise<IconComponent> {
  if (!isIconName(name)) throw new TypeError('Unknown icon');
  const existing = ready.get(name);
  if (existing) return existing;
  const batch = await batches[batchFor[name]]();
  for (const [key, glyph] of Object.entries(batch)) {
    if (isIconName(key)) ready.set(key, glyph);
  }
  return ready.get(name)!;
}

function lazyGlyph(name: IconName) {
  let icon = lazyIcons.get(name);
  if (!icon) {
    icon = lazy(async () => ({ default: await preloadIcon(name) }));
    lazyIcons.set(name, icon);
  }
  return icon;
}

export const Icon = forwardRef<SVGSVGElement, DynamicIconProps>(function Icon(
  { name, fallback, canvas, size, variant, gameVersion, ...props },
  ref,
) {
  const valid = isIconName(name);
  const ratio = valid && squareBatches.includes(batchFor[name]) ? 1 : 2;
  const slot =
    fallback === undefined ? (
      <svg
        {...props}
        {...iconFrame(ratio, { ...props, canvas, size })}
        focusable="false"
        aria-hidden="true"
        data-pending-icon={name}
      />
    ) : (
      fallback
    );
  if (!valid) return <>{slot}</>;
  const version = gameVersion === undefined ? undefined : sourceVersion(gameVersion);
  const Glyph = ready.get(name) ?? lazyGlyph(name);
  return (
    <Suspense fallback={slot}>
      <Glyph ref={ref} canvas={canvas} size={size} variant={variant} gameVersion={version} {...props} />
    </Suspense>
  );
});
Icon.displayName = 'Icon';

export {
  Icon as UnitIcon,
  isIconName as isUnitIconName,
  preloadIcon as preloadUnitIcon,
  type DynamicIconProps as DynamicUnitIconProps,
};

/**
 * The window's size and the screen's pixel ratio: `useWindowSize` and
 * `getPixelRatio`. The same names, with the same signatures, are exported
 * by `@sudobility/components-rn` (`src/lib/window-size.ts`).
 *
 * - Web (this file): `window.innerWidth` / `innerHeight`, followed through
 *   the `resize` event; `window.devicePixelRatio`. Without a window (server
 *   rendering) the size is 0 x 0 and the ratio 1.
 * - React Native: `useWindowDimensions()` and `PixelRatio.get()`.
 */
import { useEffect, useState } from 'react';
import type { ElementSize } from './element-props';

const read = (): ElementSize =>
  typeof window === 'undefined'
    ? { width: 0, height: 0 }
    : { width: window.innerWidth, height: window.innerHeight };

/** The window's size in CSS pixels / points, kept current. */
export function useWindowSize(): ElementSize {
  const [size, setSize] = useState<ElementSize>(read);
  useEffect(() => {
    const update = () => {
      const next = read();
      setSize(current =>
        current.width === next.width && current.height === next.height
          ? current
          : next
      );
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return size;
}

/** How many device pixels one CSS pixel / point is on this screen. */
export function getPixelRatio(): number {
  return typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
}

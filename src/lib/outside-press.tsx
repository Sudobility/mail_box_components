/**
 * Dismissing on a press outside: `useOutsidePress` and `OutsidePressLayer`.
 *
 * The same names, with the same signatures, are exported by
 * `@sudobility/components-rn` (`src/lib/outside-press.tsx`). Shared code uses
 * both together, and each platform does its half:
 *
 * ```tsx
 * const ref = useRef(null);
 * useOutsidePress(ref, close, { enabled: open });
 * …
 * {open && <OutsidePressLayer onPress={close} />}
 * <Box ref={ref}>…</Box>
 * ```
 *
 * - Web (this file): `useOutsidePress` listens for `pointerdown` on
 *   `document` and calls the handler when the press is outside the ref's
 *   element (the rule of `hooks/useClickOutside`, which stays as it is for
 *   its own callers: `mousedown`/`touchstart`, and it passes the event).
 *   `OutsidePressLayer` renders nothing.
 * - React Native: there is no document to listen on, so the hook does
 *   nothing and `OutsidePressLayer` is a transparent pressable filling its
 *   parent, behind the content, that calls `onPress`.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { elementOf } from './element-props';
import { cn } from './utils';

/**
 * A ref to the element (web) or view (React Native) presses are inside of:
 * a DOM element, or the `ElementHandle` a `Box` gives through `handle`.
 */
export interface OutsidePressRef {
  readonly current: unknown;
}

export interface OutsidePressOptions {
  /** Listen at all. Default true. */
  enabled?: boolean;
}

export interface OutsidePressLayerProps {
  /** Called when the layer is pressed (React Native only). */
  onPress: () => void;
  /** Render the layer at all. Default true. */
  enabled?: boolean;
}

/**
 * Calls `handler` on a `pointerdown` outside the ref's element. On React
 * Native this hook does nothing: render an `OutsidePressLayer` too.
 */
export function useOutsidePress(
  ref: OutsidePressRef,
  handler: () => void,
  options: OutsidePressOptions = {}
): void {
  const { enabled = true } = options;
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;
    const listener = (event: Event) => {
      const element = elementOf(ref?.current);
      if (!element) return;
      if (element.contains((event.target as Node) || null)) return;
      handlerRef.current();
    };
    document.addEventListener('pointerdown', listener);
    return () => document.removeEventListener('pointerdown', listener);
  }, [ref, enabled]);
}

/**
 * Web: renders nothing (`useOutsidePress` does the work). React Native: the
 * transparent pressable behind the content.
 */
export function OutsidePressLayer(_props: OutsidePressLayerProps): ReactNode {
  return null;
}
OutsidePressLayer.displayName = 'OutsidePressLayer';

export interface OutsidePressBoxProps {
  children?: ReactNode;
  /** Called on a press outside the box. */
  onOutsidePress: () => void;
  /** Listen at all (the menu is open). Default true. */
  enabled?: boolean;
  /** Classes of the box around the children. */
  className?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /**
   * Web: which event counts as a press: `'pointerdown'` (default, as
   * `useOutsidePress`) or `'mousedown'` (what older code listened for; a
   * synthetic mouse event of a test reaches it). React Native ignores it.
   */
  pressEvent?: 'pointerdown' | 'mousedown';
  /**
   * React Native: render the transparent pressable that catches the outside
   * press (it fills the nearest positioned ancestor, behind the box).
   * Default true. `false`: the box alone, and `onOutsidePress` is never
   * called there. The web has the document to listen on and ignores it.
   */
  nativeLayer?: boolean;
}

/**
 * A box that reports a press outside itself: `useOutsidePress` and
 * `OutsidePressLayer` behind one component.
 */
export function OutsidePressBox({
  children,
  onOutsidePress,
  enabled = true,
  className,
  testID,
  pressEvent = 'pointerdown',
  nativeLayer: _nativeLayer,
}: OutsidePressBoxProps): ReactNode {
  const root = useRef<HTMLDivElement | null>(null);
  const latest = useRef(onOutsidePress);
  useEffect(() => {
    latest.current = onOutsidePress;
  });
  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;
    const listener = (event: Event) => {
      const element = root.current;
      if (!element || element.contains(event.target as Node | null)) return;
      latest.current();
    };
    document.addEventListener(pressEvent, listener);
    return () => document.removeEventListener(pressEvent, listener);
  }, [enabled, pressEvent]);
  return (
    <div ref={root} data-testid={testID} className={cn(className)}>
      {children}
    </div>
  );
}
OutsidePressBox.displayName = 'OutsidePressBox';

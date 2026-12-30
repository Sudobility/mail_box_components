import React, { useRef } from 'react';
import { cn } from '../lib/utils';
import {
  dataAttributes,
  dynamicCss,
  elementOf,
  type DataAttributes,
  type DynamicStyle,
  type ElementHandle,
} from '../lib/element-props';

/**
 * DragSurface: an area that reports a drag (a pan) across it.
 *
 * A component rather than a hook, because the handlers of a drag cannot be
 * spread the same way on a DOM element and on a React Native view. One
 * interface on both platforms (the React Native twin in
 * `@sudobility/components-rn` takes the same props):
 *
 * - **Web (this file):** pointer events on a `<div>` with pointer capture,
 *   so the drag keeps reporting when the pointer leaves the surface, and
 *   `touch-action: none`, so a touch drags instead of scrolling the page.
 *   Only the primary button starts a drag.
 * - **React Native:** a `PanResponder` on a `View`.
 *
 * Every callback gets a `DragPoint`: `x`/`y` relative to the surface's
 * top-left corner (or, with `relativeTo`, to that element's: a board inside
 * a scroller, so the point is in the board's own coordinates however far it
 * is scrolled), `dx`/`dy` from where the drag started, `clientX`/`clientY`
 * in the window. `onDragEnd` is also called when the drag is cancelled (the
 * browser or the system took the gesture), with the last point, unless
 * `onDragCancel` is given, which is then called instead. `disabled` starts
 * no drag. `stopPropagation` keeps a drag that starts here from also
 * starting one on a `DragSurface` around this one (a port inside a node).
 *
 * @example
 * ```tsx
 * <DragSurface onDragMove={p => setOffset(p.dx)} className="h-40">
 *   <Text>Drag me</Text>
 * </DragSurface>
 * ```
 */

/** A point of a drag, in the surface's (or `relativeTo`'s) coordinates. */
export type DragPoint = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** The same point in the window. */
  clientX: number;
  clientY: number;
};

export interface DragSurfaceProps {
  children?: React.ReactNode;
  onDragStart?: (p: DragPoint) => void;
  onDragMove?: (p: DragPoint) => void;
  onDragEnd?: (p: DragPoint) => void;
  disabled?: boolean;
  className?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /**
   * The drag was cancelled (the browser or the system took the gesture, or
   * Escape on the web). Without it a cancelled drag calls `onDragEnd`.
   */
  onDragCancel?: (p: DragPoint) => void;
  /**
   * Measure `x` / `y` from this element's top-left corner instead of the
   * surface's own: the `handle` of a `Box` (the board the surface sits in).
   */
  relativeTo?: React.RefObject<ElementHandle | null>;
  /**
   * A drag that starts here does not start one on an enclosing
   * `DragSurface`. React Native: the innermost surface always takes the
   * gesture, with or without it.
   */
  stopPropagation?: boolean;
  /** The element rendered. React Native has one container and ignores it. */
  as?: 'div' | 'span';
  /** The browser's own tooltip. React Native ignores it. */
  title?: string;
  'aria-label'?: string;
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
}

interface ActiveDrag {
  pointerId: number;
  startX: number;
  startY: number;
}

export const DragSurface: React.FC<DragSurfaceProps> = ({
  children,
  onDragStart,
  onDragMove,
  onDragEnd,
  disabled = false,
  className,
  testID,
  onDragCancel,
  relativeTo,
  stopPropagation = false,
  as: Element = 'div',
  title,
  'aria-label': ariaLabel,
  data,
  dynamicStyle,
}) => {
  const drag = useRef<ActiveDrag | null>(null);
  const last = useRef<DragPoint | null>(null);
  const surface = useRef<HTMLElement | null>(null);
  const cancelRef = useRef(onDragCancel ?? onDragEnd);
  cancelRef.current = onDragCancel ?? onDragEnd;

  // Escape cancels a drag in progress.
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const active = drag.current;
      if (event.key !== 'Escape' || !active) return;
      drag.current = null;
      const element = surface.current;
      if (element?.hasPointerCapture?.(active.pointerId)) {
        element.releasePointerCapture(active.pointerId);
      }
      if (last.current) cancelRef.current?.(last.current);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const pointOf = (
    e: React.PointerEvent<HTMLElement>,
    active: ActiveDrag
  ): DragPoint => {
    const origin = relativeTo ? elementOf(relativeTo.current) : null;
    const rect = (origin ?? e.currentTarget).getBoundingClientRect();
    const point = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      dx: e.clientX - active.startX,
      dy: e.clientY - active.startY,
      clientX: e.clientX,
      clientY: e.clientY,
    };
    last.current = point;
    return point;
  };

  const finish = (e: React.PointerEvent<HTMLElement>) => {
    const active = drag.current;
    if (!active || active.pointerId !== e.pointerId) return;
    drag.current = null;
    const element = e.currentTarget;
    if (element.hasPointerCapture?.(e.pointerId)) {
      element.releasePointerCapture(e.pointerId);
    }
    const point = pointOf(e, active);
    if (e.type === 'pointercancel' && onDragCancel) onDragCancel(point);
    else onDragEnd?.(point);
  };

  return (
    <Element
      ref={(node: HTMLElement | null) => {
        surface.current = node;
      }}
      data-testid={testID}
      data-disabled={disabled || undefined}
      {...dataAttributes(data)}
      title={title}
      aria-label={ariaLabel}
      className={cn('select-none', className)}
      style={{ touchAction: 'none', ...dynamicCss(dynamicStyle) }}
      onPointerDown={(e: React.PointerEvent<HTMLElement>) => {
        if (disabled || drag.current || e.button > 0) return;
        if (stopPropagation) e.stopPropagation();
        const active = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
        };
        drag.current = active;
        // Absent in some test environments; the drag still works inside
        // the surface without it.
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onDragStart?.(pointOf(e, active));
      }}
      onPointerMove={(e: React.PointerEvent<HTMLElement>) => {
        const active = drag.current;
        if (!active || active.pointerId !== e.pointerId) return;
        onDragMove?.(pointOf(e, active));
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
    >
      {children}
    </Element>
  );
};

DragSurface.displayName = 'DragSurface';

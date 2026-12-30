/**
 * Props every element-like component of the package takes the same way, so
 * shared `@sudobility/ui` code can say them once for the web and React
 * Native. `@sudobility/components-rn` exports the same names.
 */
import type React from 'react';

/**
 * Values for `data-*` attributes: `{ state: 'open', index: 2 }` renders
 * `data-state="open" data-index="2"`. `undefined` leaves the attribute out;
 * a boolean is written out (`"true"` / `"false"`), so a test or a style can
 * tell "off" from "not stated": pass `flag || undefined` for an attribute
 * that is present only when on. React Native has no such attributes and
 * ignores the prop.
 */
export type DataAttributes = Record<
  string,
  string | number | boolean | undefined
>;

/** `data` as DOM attributes. */
export function dataAttributes(
  data: DataAttributes | undefined
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!data) return out;
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    out[`data-${key}`] = String(value);
  }
  return out;
}

/**
 * Inline style for values that come from data (a colour picked by the user,
 * a measured size, a percentage): what a class cannot say. Numbers are CSS
 * pixels (React Native: points); strings are CSS lengths or percentages
 * (React Native takes percentages). Layout and theme colours stay classes.
 */
export interface DynamicStyle {
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  opacity?: number;
  width?: number | string;
  height?: number | string;
  minWidth?: number | string;
  minHeight?: number | string;
  maxWidth?: number | string;
  maxHeight?: number | string;
  top?: number | string;
  left?: number | string;
  right?: number | string;
  bottom?: number | string;
  flexGrow?: number;
  flexShrink?: number;
  flexBasis?: number | string;
  aspectRatio?: number;
  zIndex?: number;
  borderWidth?: number;
  borderRadius?: number;
  fontSize?: number;
  /**
   * A number is CSS pixels / points (not a multiplier). A string is a CSS
   * length (`'0.2in'`); React Native takes a plain number in it (`'18'`,
   * `'18px'`) and ignores any other unit.
   */
  lineHeight?: number | string;
  /** A font the app has loaded (the family's CSS / native name). */
  fontFamily?: string;
  fontWeight?: 'normal' | 'bold' | number;
  fontStyle?: 'normal' | 'italic';
  textDecorationLine?:
    'none' | 'underline' | 'line-through' | 'underline line-through';
  /** React Native: iOS only. */
  textDecorationStyle?: 'solid' | 'double' | 'dotted' | 'dashed';
  borderTopColor?: string;
  borderRightColor?: string;
  borderBottomColor?: string;
  borderLeftColor?: string;
  position?: 'absolute' | 'relative';
  /** A shift, in CSS pixels / points (a transform: no layout change). */
  translateX?: number;
  translateY?: number;
  /** A scale factor (1: unchanged). */
  scale?: number;
  /** A rotation in degrees, clockwise. */
  rotate?: number;
  /**
   * A CSS `box-shadow` (`'inset 0 2px 4px rgba(0,0,0,0.45)'`). React Native:
   * the same string where the platform draws box shadows (the new
   * architecture, 0.76 and later); ignored elsewhere.
   */
  boxShadow?: string;
}

/** A `DynamicStyle` as CSS. */
export function dynamicCss(
  style: DynamicStyle | undefined
): React.CSSProperties | undefined {
  if (!style) return undefined;
  const {
    lineHeight,
    borderWidth,
    translateX,
    translateY,
    scale,
    rotate,
    ...rest
  } = style;
  const transform = [
    translateX !== undefined || translateY !== undefined
      ? `translate(${translateX ?? 0}px, ${translateY ?? 0}px)`
      : '',
    scale !== undefined ? `scale(${scale})` : '',
    rotate !== undefined ? `rotate(${rotate}deg)` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    ...rest,
    ...(transform ? { transform } : {}),
    // A unitless CSS line-height is a multiplier; React Native's is points.
    ...(lineHeight !== undefined
      ? {
          lineHeight:
            typeof lineHeight === 'number' ? `${lineHeight}px` : lineHeight,
        }
      : {}),
    ...(borderWidth !== undefined
      ? { borderWidth, borderStyle: 'solid' as const }
      : {}),
  };
}

/** The size a component reports to `onResize`, in CSS pixels / points. */
export interface ElementSize {
  width: number;
  height: number;
}

/**
 * A key press reaching a container (`Box` `onKeyDown`): the fields of the
 * web's keyboard event both platforms can give.
 */
export interface ElementKeyEvent {
  /** The web's `KeyboardEvent.key`: `'a'`, `'Enter'`, `'Escape'`, … */
  readonly key: string;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
  preventDefault(): void;
  stopPropagation(): void;
}

/** A point in the window, in CSS pixels / points. */
export interface WindowPoint {
  x: number;
  y: number;
}

/**
 * Where a press landed in the pressed element (`onPressAt` of `Box` and
 * `Pressable`): `x` / `y` from the element's own top-left corner, the
 * element's drawn size, and the same point in the window.
 */
export interface PressPoint {
  x: number;
  y: number;
  /** The element's size on screen now. */
  width: number;
  height: number;
  clientX: number;
  clientY: number;
  /**
   * The press was on the element itself, not on something inside it (the
   * bare background of a board). React Native: on the view that took the
   * touch.
   */
  self: boolean;
}

/**
 * What an element-like component hands out through its `handle` prop: the
 * few things shared code does to an element on both platforms. It is also
 * what `useOutsidePress` takes as its ref.
 */
export interface ElementHandle {
  /** Gives it keyboard focus (it needs a `tabIndex`). */
  focus(): void;
  blur(): void;
  /**
   * Scrolls the nearest scroller so the element shows (`block: 'nearest'`).
   * React Native: does nothing (a `ScrollArea` scrolls by its own handle).
   */
  scrollIntoView(): void;
  /** Its box in the window, or `null` while it is not mounted. */
  measure(): Promise<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>;
}

const handleElements = new WeakMap<object, () => HTMLElement | null>();

/** An `ElementHandle` over a DOM element (read when used, not when made). */
export function elementHandle(get: () => HTMLElement | null): ElementHandle {
  const handle: ElementHandle = {
    focus: () => get()?.focus(),
    blur: () => get()?.blur(),
    scrollIntoView: () => get()?.scrollIntoView?.({ block: 'nearest' }),
    measure: () => {
      const rect = get()?.getBoundingClientRect();
      return Promise.resolve(
        rect
          ? {
              x: rect.left,
              y: rect.top,
              width: rect.width,
              height: rect.height,
            }
          : null
      );
    },
  };
  handleElements.set(handle, get);
  return handle;
}

/** The DOM element behind a ref's value: an element or an `ElementHandle`. */
export function elementOf(value: unknown): HTMLElement | null {
  if (typeof Node !== 'undefined' && value instanceof Node) {
    return value as HTMLElement;
  }
  if (value && typeof value === 'object') {
    return handleElements.get(value)?.() ?? null;
  }
  return null;
}

/** A click as a `PressPoint` of the element the handler is on. */
export function pressPointOf(event: {
  clientX: number;
  clientY: number;
  target: EventTarget | null;
  currentTarget: Element;
}): PressPoint {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
    width: rect.width,
    height: rect.height,
    clientX: event.clientX,
    clientY: event.clientY,
    self: event.target === event.currentTarget,
  };
}

/** What a text field hands out through its `handle` prop. */
export interface InputHandle {
  focus(): void;
  blur(): void;
  /** Selects all its text (and focuses it). */
  select(): void;
}

/** The window box of an element: what `ElementHandle.measure()` resolves. */
export interface ElementBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The modifier keys held when a pointer event happened. */
export interface PressModifiers {
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}

/** How far a scroller is scrolled, in CSS pixels / points. */
export interface ScrollOffset {
  x: number;
  y: number;
}

/** What a `ScrollArea` hands out through its `handle` prop. */
export interface ScrollAreaHandle {
  /** Scrolls to an offset; an axis left out keeps its position. */
  scrollTo(to: { x?: number; y?: number; animated?: boolean }): void;
}

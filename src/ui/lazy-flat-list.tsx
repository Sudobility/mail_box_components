import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../lib/utils';

/**
 * The paddings and spacing of a list's content, as numbers of CSS pixels
 * (React Native: points). The subset of a React Native `ViewStyle` a list's
 * `contentContainerStyle` is used for, so shared code writes one object.
 */
export interface LazyListContentStyle {
  padding?: number;
  paddingTop?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  paddingRight?: number;
  paddingHorizontal?: number;
  paddingVertical?: number;
  gap?: number;
  flexGrow?: number;
  /** Where the content sits along the scroll axis (a centred empty state). */
  justifyContent?: 'flex-start' | 'center' | 'flex-end';
}

export interface LazyFlatListProps<T> {
  /** The full list of items. All slots are laid out; only near-viewport slots mount their content. */
  items: T[];
  /** Renders the (potentially expensive) content for an item once it nears the viewport. */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Stable key per item. */
  keyExtractor: (item: T, index: number) => string;
  /** Classes for the container element (apply your grid/flex layout here). */
  className?: string;
  /** Classes applied to every item wrapper. */
  itemClassName?: string;
  /**
   * Classes used to reserve each item's box before its content mounts (e.g.
   * `aspect-[3/4]`). Reserving space is what makes laziness work: without a
   * sized placeholder every slot would sit at the top and all mount at once.
   */
  reserveClassName?: string;
  /** Fallback space reservation (min-height, px) when `reserveClassName` is not given. */
  estimatedItemHeight?: number;
  /** Placeholder shown before an item mounts. Defaults to a pulsing skeleton. */
  renderPlaceholder?: (item: T, index: number) => React.ReactNode;
  /** How far outside the viewport to begin mounting items. Default `'600px'`. */
  rootMargin?: string;
  /** Rendered instead of the list when `items` is empty. */
  empty?: React.ReactNode;
  /** Rendered after the list (e.g. a load-more spinner). */
  footer?: React.ReactNode;
  /** Called once the final item nears the viewport — a hook for cursor pagination. */
  onEndReached?: () => void;
  /** Rendered above the list, also when it is empty (an error, a filter bar). */
  header?: React.ReactNode;
  /**
   * The items as a grid of this many equal columns. Left out, the layout is
   * the caller's (`className`), as before.
   */
  numColumns?: number;
  /** With `numColumns`: the space between columns and between rows, in px. */
  gap?: number;
  /**
   * Paddings (and `gap`, `flexGrow`) of the list's container, as on React
   * Native, where a host passes its safe-area insets this way.
   */
  contentContainerStyle?: LazyListContentStyle;
  /**
   * React Native: pull to refresh. A page in a browser is refreshed by the
   * browser, so the web accepts both props and ignores them.
   */
  onRefresh?: () => void;
  refreshing?: boolean;
}

const px = (value: number | undefined) =>
  value === undefined ? undefined : `${value}px`;

/** A React Native content style as CSS. */
function contentCss(
  style: LazyListContentStyle | undefined
): React.CSSProperties | undefined {
  if (!style) return undefined;
  const css: React.CSSProperties = {};
  if (style.padding !== undefined) css.padding = px(style.padding);
  const top = style.paddingTop ?? style.paddingVertical;
  const bottom = style.paddingBottom ?? style.paddingVertical;
  const left = style.paddingLeft ?? style.paddingHorizontal;
  const right = style.paddingRight ?? style.paddingHorizontal;
  if (top !== undefined) css.paddingTop = px(top);
  if (bottom !== undefined) css.paddingBottom = px(bottom);
  if (left !== undefined) css.paddingLeft = px(left);
  if (right !== undefined) css.paddingRight = px(right);
  if (style.gap !== undefined) css.gap = px(style.gap);
  if (style.flexGrow !== undefined) css.flexGrow = style.flexGrow;
  if (style.justifyContent !== undefined) {
    css.display = 'flex';
    css.flexDirection = 'column';
    css.justifyContent = style.justifyContent;
  }
  return css;
}

/**
 * LazyFlatList
 *
 * A layout-agnostic collection that lazily mounts item content as it scrolls
 * near the viewport, then keeps it mounted. Every slot reserves its space up
 * front (so scroll height is correct), but the expensive part of an item — an
 * authenticated image fetch, a heavy chart — does not run until the item is
 * about to be seen. This avoids the "load every image at once" stall on large
 * galleries without the reflow risk of unmounting offscreen items.
 *
 * You own the layout: pass your grid/flex classes via `className` and the
 * per-item box via `reserveClassName` (e.g. `aspect-[3/4]`).
 *
 * @example
 * ```tsx
 * <LazyFlatList
 *   items={images}
 *   keyExtractor={(img) => img.id}
 *   className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
 *   reserveClassName="aspect-[3/4]"
 *   renderItem={(img) => <ImageTile imageId={img.id} alt={img.alt} />}
 * />
 * ```
 */
export function LazyFlatList<T>({
  items,
  renderItem,
  keyExtractor,
  className,
  itemClassName,
  reserveClassName,
  estimatedItemHeight,
  renderPlaceholder,
  rootMargin = '600px',
  empty,
  footer,
  onEndReached,
  header,
  numColumns,
  gap,
  contentContainerStyle,
}: LazyFlatListProps<T>) {
  const content = contentCss(contentContainerStyle);

  if (items.length === 0 && empty !== undefined) {
    // With nothing around it the empty state is returned bare, as before.
    if (header === undefined && content === undefined) return <>{empty}</>;
    return (
      <>
        {header}
        <div style={content}>{empty}</div>
      </>
    );
  }

  // As a style, not a class: a `grid-cols-N` class built here would exist
  // only in an app whose Tailwind build happens to generate it.
  const grid: React.CSSProperties | undefined =
    numColumns && numColumns > 1
      ? {
          display: 'grid',
          gridTemplateColumns: `repeat(${numColumns}, minmax(0, 1fr))`,
          ...(gap !== undefined ? { gap: px(gap) } : {}),
        }
      : undefined;
  const style = grid || content ? { ...content, ...grid } : undefined;

  return (
    <>
      {header}
      <div className={className} style={style}>
        {items.map((item, index) => {
          const key = keyExtractor(item, index);
          return (
            <LazyItem
              key={key}
              rootMargin={rootMargin}
              className={cn(reserveClassName, itemClassName)}
              minHeight={reserveClassName ? undefined : estimatedItemHeight}
              placeholder={
                renderPlaceholder ? (
                  renderPlaceholder(item, index)
                ) : (
                  <div className='h-full w-full animate-pulse rounded-lg bg-muted' />
                )
              }
              onReveal={
                onEndReached && index === items.length - 1
                  ? onEndReached
                  : undefined
              }
            >
              {renderItem(item, index)}
            </LazyItem>
          );
        })}
        {footer}
      </div>
    </>
  );
}

interface LazyItemProps {
  children: React.ReactNode;
  placeholder: React.ReactNode;
  rootMargin: string;
  className?: string;
  minHeight?: number;
  onReveal?: () => void;
}

/** A single slot that mounts its children once it intersects (and stays mounted). */
function LazyItem({
  children,
  placeholder,
  rootMargin,
  className,
  minHeight,
  onReveal,
}: LazyItemProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el) return;

    // Without IntersectionObserver (older/test environments), render eagerly.
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin, visible]);

  // Fire the end-reached hook once this (final) slot has been revealed.
  useEffect(() => {
    if (visible) onReveal?.();
  }, [visible, onReveal]);

  return (
    <div
      ref={ref}
      className={className}
      style={minHeight != null ? { minHeight } : undefined}
    >
      {visible ? children : placeholder}
    </div>
  );
}

import React from 'react';
import { cn } from '../lib/utils';
import type {
  ElementSize,
  ScrollAreaHandle,
  ScrollOffset,
} from '../lib/element-props';

export interface ScrollAreaProps {
  /** Scrollable content */
  children: React.ReactNode;
  /** Maximum height */
  maxHeight?: string | number;
  /** Hide scrollbar */
  hideScrollbar?: boolean;
  /** Scroll direction */
  direction?: 'vertical' | 'horizontal' | 'both';
  /** Additional className */
  className?: string;
  /**
   * The accessible name of the scrolling region. With it the area is a
   * `region` landmark on the web.
   */
  'aria-label'?: string;
  /**
   * React Native: whether a tap on a control inside the area, while the
   * keyboard is up, reaches the control (`'handled'`, `'always'`) or only
   * dismisses the keyboard (`'never'`). The web has no such step between a
   * tap and its target, and ignores it.
   */
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /** A handle on the scroller: `scrollTo({ x, y, animated })`. Any React ref. */
  handle?: React.Ref<ScrollAreaHandle>;
  /** The reader (or `scrollTo`) scrolled it, to this offset. */
  onScroll?: (offset: ScrollOffset) => void;
  /**
   * Called with the scroller's own size (not its content's) when it is laid
   * out and whenever it changes.
   */
  onResize?: (size: ElementSize) => void;
  /**
   * Whether the reader can scroll it by dragging (a touch; `false` leaves
   * `scrollTo`, and on the web the wheel and trackpad, which do not fight a
   * finger on the content). Web `false`: `touch-action: none`. Default true.
   */
  scrollEnabled?: boolean;
  /**
   * Whether it scrolls past its ends and springs back (iOS). `false` also
   * keeps the scroll from chaining to the page on the web
   * (`overscroll-behavior: contain`). Default: the platform's.
   */
  bounces?: boolean;
  /**
   * Centres a content smaller than the scroller on the scroll axis (a
   * short strip in a wide box); a larger one starts at its start and
   * scrolls. The content is wrapped in one box that is at least as large
   * as the scroller. Default false.
   */
  centerContent?: boolean;
}

/*
  `scrollbar-width: none` hides the scrollbar in Firefox and current
  Chromium; WebKit (Safari, iOS) only hears its own pseudo-element, which an
  inline style cannot reach. One rule, added to the page the first time a
  hidden scrollbar is asked for.
*/
const HIDE_RULE_ID = 'sudobility-scroll-area-hide-scrollbar';
function ensureHideRule(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(HIDE_RULE_ID)) return;
  const style = document.createElement('style');
  style.id = HIDE_RULE_ID;
  style.textContent =
    '[data-scrollbar="hidden"]::-webkit-scrollbar{display:none;width:0;height:0}';
  document.head.appendChild(style);
}

/**
 * ScrollArea Component
 *
 * Container with custom scrollbar styling and overflow control.
 * Provides consistent scrollable areas across the application.
 *
 * @example
 * ```tsx
 * <ScrollArea maxHeight="400px">
 *   <div>Long content...</div>
 * </ScrollArea>
 * ```
 *
 * @example
 * ```tsx
 * <ScrollArea direction="horizontal" hideScrollbar>
 *   <div className="w-[2000px]">Wide content</div>
 * </ScrollArea>
 * ```
 */
export const ScrollArea: React.FC<ScrollAreaProps> = ({
  children,
  maxHeight,
  hideScrollbar = false,
  direction = 'vertical',
  className,
  'aria-label': ariaLabel,
  testID,
  handle,
  onScroll,
  onResize,
  scrollEnabled = true,
  bounces,
  centerContent = false,
}) => {
  React.useLayoutEffect(() => {
    if (hideScrollbar) ensureHideRule();
  }, [hideScrollbar]);
  const scroller = React.useRef<HTMLDivElement | null>(null);
  React.useImperativeHandle(
    handle,
    () => ({
      scrollTo: ({ x, y, animated }) => {
        const node = scroller.current;
        if (!node) return;
        if (animated && typeof node.scrollTo === 'function') {
          node.scrollTo({ left: x, top: y, behavior: 'smooth' });
          return;
        }
        if (x !== undefined) node.scrollLeft = x;
        if (y !== undefined) node.scrollTop = y;
      },
    }),
    []
  );
  const resize = React.useRef(onResize);
  resize.current = onResize;
  const observes = onResize !== undefined;
  React.useEffect(() => {
    const node = scroller.current;
    if (!observes || !node) return undefined;
    const report = () =>
      resize.current?.({ width: node.clientWidth, height: node.clientHeight });
    report();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(report);
    observer.observe(node);
    return () => observer.disconnect();
  }, [observes]);

  // Overflow configurations
  const overflowClasses = {
    vertical: 'overflow-y-auto overflow-x-hidden',
    horizontal: 'overflow-x-auto overflow-y-hidden',
    both: 'overflow-auto',
  };

  // Scrollbar styling
  const scrollbarClasses = hideScrollbar
    ? 'scrollbar-hide'
    : cn(
        // Custom scrollbar styling
        'scrollbar-thin',
        'scrollbar-thumb-border scrollbar-track-muted',
        'hover:scrollbar-thumb-muted-foreground'
      );

  /*
    The classes above need a scrollbar plugin in the consuming app. The
    standard properties need nothing, and take the theme's colours in light
    and dark alike (a fixed gray-100 track was a light band in dark mode).
  */
  const scrollbarStyle: React.CSSProperties = hideScrollbar
    ? { scrollbarWidth: 'none' }
    : {
        scrollbarWidth: 'thin',
        scrollbarColor:
          'hsl(var(--border, 0 0% 80%)) hsl(var(--muted, 0 0% 96%))',
      };

  const maxHeightStyle =
    typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight;

  return (
    <div
      role={ariaLabel ? 'region' : undefined}
      aria-label={ariaLabel}
      data-testid={testID}
      data-scrollbar={hideScrollbar ? 'hidden' : undefined}
      ref={scroller}
      onScroll={
        onScroll
          ? event =>
              onScroll({
                x: event.currentTarget.scrollLeft,
                y: event.currentTarget.scrollTop,
              })
          : undefined
      }
      className={cn(
        'relative',
        bounces === false && 'overscroll-contain',
        overflowClasses[direction],
        scrollbarClasses,
        className
      )}
      style={{
        ...scrollbarStyle,
        ...(maxHeightStyle ? { maxHeight: maxHeightStyle } : {}),
        ...(scrollEnabled ? {} : { touchAction: 'none' as const }),
      }}
    >
      {centerContent ? (
        <div
          data-slot='scroll-area-content'
          style={{
            display: 'flex',
            flexDirection: direction === 'vertical' ? 'column' : 'row',
            justifyContent: 'center',
            ...(direction === 'vertical'
              ? { minHeight: '100%', height: 'max-content' }
              : { minWidth: '100%', width: 'max-content' }),
          }}
        >
          {children}
        </div>
      ) : (
        children
      )}
    </div>
  );
};

import { default as React, type CSSProperties, ReactNode } from 'react';

/**
 * The style of the content region, as an object: on the web a
 * `CSSProperties` or a plain `{ paddingBottom: 24 }`; on React Native (the
 * twin in `@sudobility/components-rn`, and `@sudobility/ui`'s contract, which
 * reads this type) a `ViewStyle`, such as the host's safe-area scroll insets.
 *
 * The `object` member is on purpose: React Native's `ViewStyle` is an
 * interface (no index signature) whose values are not only strings and
 * numbers, so no narrower type written here takes it without importing React
 * Native's types into web code. Each platform's `ContentLayout` hands the
 * object to its own style system. (Written as a union so the type keeps its
 * name in declarations: `@sudobility/ui`'s generator pairs the two
 * packages' props by that name.)
 */
export type ContentContainerStyle = CSSProperties | object;

export interface ContentLayoutProps {
  /**
   * Fixed header region, pinned to the top of the scroll area — it stays put
   * while the content scrolls beneath it. The consumer owns its content,
   * background, padding, and styling.
   */
  header: ReactNode;
  /**
   * Scrollable content region that fills the space between the header and
   * footer. The consumer owns its content and padding.
   */
  children: ReactNode;
  /**
   * Optional fixed footer region, pinned to the bottom of the scroll area. The
   * consumer owns its content, background, padding, and styling.
   */
  footer?: ReactNode;
  /** Optional class for the root container. */
  className?: string;
  /** Optional class for the content region. */
  contentClassName?: string;
  /**
   * Optional inline style of the content region: a style object of the
   * platform (`CSSProperties` here, a `ViewStyle` on React Native).
   */
  contentContainerStyle?: ContentContainerStyle;
  /**
   * Pull to refresh on React Native. Accepted for parity and ignored on the
   * web, which has no pull-to-refresh gesture: the browser reloads instead.
   */
  onRefresh?: () => void;
  /** React Native's refresh indicator state; ignored on the web. */
  refreshing?: boolean;
}

/**
 * A pure layout primitive: a header pinned to the top, a scrollable content
 * region in the middle, and an optional footer pinned to the bottom.
 *
 * It draws nothing and adds no padding or margins of its own — every visual
 * concern (background, borders, spacing) belongs to the header / content /
 * footer the consumer provides. Because the pinned regions overlay the
 * scrolling content, the consumer should give the header and footer their own
 * opaque background so content does not show through.
 *
 * Pinning is done with `position: sticky`, so it works inside any scrolling
 * ancestor (e.g. a master/detail detail panel) with no height plumbing. When
 * the parent is height-bounded the footer rests at the bottom; otherwise it
 * sits after the content and pins on scroll.
 */
export const ContentLayout: React.FC<ContentLayoutProps> = ({
  header,
  children,
  footer,
  className = '',
  contentClassName = '',
  contentContainerStyle,
  // Accepted for React Native parity; the web has no pull-to-refresh.
  onRefresh: _onRefresh,
  refreshing: _refreshing,
}) => {
  return (
    <div className={`flex min-h-full flex-col ${className}`}>
      <div className='sticky top-0 z-20 flex-shrink-0'>{header}</div>
      <div
        className={`flex-1 ${contentClassName}`}
        style={contentContainerStyle as CSSProperties | undefined}
      >
        {children}
      </div>
      {footer != null && (
        <div className='sticky bottom-0 z-20 flex-shrink-0'>{footer}</div>
      )}
    </div>
  );
};

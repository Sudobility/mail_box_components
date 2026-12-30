import React, { useState } from 'react';
import { cn } from '../lib/utils';

/**
 * Disclosure: a heading that shows or hides the content under it.
 *
 * One interface on both platforms (the React Native twin in
 * `@sudobility/components-rn` takes the same props):
 *
 * - **Web (this file):** a native `<details>` with a `<summary>`, so the
 *   browser's own semantics hold: Enter/Space on the summary, the
 *   `open` attribute, find-in-page opening a closed one. The `open` attribute
 *   always follows the component's state: a click on the summary is
 *   intercepted and goes through `onOpenChange`, and a toggle the browser
 *   makes itself (find-in-page) is reported the same way, or undone when the
 *   disclosure is controlled and the owner does not follow.
 * - **React Native:** a pressable heading announced as a button with its
 *   expanded state, and the content rendered only while open.
 *
 * Controlled with `open` + `onOpenChange`, or uncontrolled with
 * `defaultOpen`. `disabled` keeps the current state and ignores presses.
 * The content stays mounted on web while closed (as `<details>` does) and is
 * unmounted on React Native.
 *
 * @example
 * ```tsx
 * <Disclosure summary="Advanced" defaultOpen>
 *   <Text>…</Text>
 * </Disclosure>
 * ```
 */
export interface DisclosureProps {
  /** The heading that is always shown and toggles the content. */
  summary: React.ReactNode;
  children: React.ReactNode;
  /** Controlled open state. */
  open?: boolean;
  /** Open state at mount, when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
  summaryClassName?: string;
  contentClassName?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /** The test id of the summary (what a test presses to toggle). */
  summaryTestID?: string;
  /**
   * Whether the open / closed marker is drawn before the summary. Web: the
   * browser's own triangle of `<summary>` (`false` hides it). React Native:
   * a small chevron (right when closed, down when open). Default true.
   */
  marker?: boolean;
}

export const Disclosure: React.FC<DisclosureProps> = ({
  summary,
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  className,
  summaryClassName,
  contentClassName,
  testID,
  summaryTestID,
  marker = true,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const controlled = open !== undefined;
  const isOpen = controlled ? open : internalOpen;

  const change = (next: boolean) => {
    if (!controlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <details
      open={isOpen}
      data-testid={testID}
      data-disabled={disabled || undefined}
      className={className}
      onToggle={e => {
        // Fired for this element only (it does not bubble in the DOM, but
        // React delivers a nested disclosure's toggle to its ancestors).
        if (e.target !== e.currentTarget) return;
        const element = e.currentTarget;
        if (element.open === isOpen) return;
        if (disabled) {
          element.open = isOpen;
          return;
        }
        change(element.open);
        // Controlled and the owner may not follow: keep the attribute on
        // the state until a re-render says otherwise.
        if (controlled) element.open = isOpen;
      }}
    >
      <summary
        aria-disabled={disabled || undefined}
        data-testid={summaryTestID}
        className={cn(
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          !marker && 'list-none [&::-webkit-details-marker]:hidden',
          summaryClassName
        )}
        onClick={e => {
          // The state decides, not the browser's own toggle.
          e.preventDefault();
          if (!disabled) change(!isOpen);
        }}
      >
        {summary}
      </summary>
      <div className={contentClassName}>{children}</div>
    </details>
  );
};

Disclosure.displayName = 'Disclosure';

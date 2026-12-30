import React, { useEffect, useState } from 'react';
import { cn } from '../lib/utils';

/**
 * Reveal: a block that appears when it is wanted and goes when it is
 * not, animated both ways, and unreachable while it is gone.
 *
 * One interface on both platforms (the React Native twin in
 * `@sudobility/components-rn` takes the same props):
 *
 * - **Web (this file):** the block stays mounted. Its height is animated
 *   without knowing it (`grid-template-rows` from `0fr` to `1fr`) together
 *   with its opacity; while closed it is `aria-hidden` and `inert`, so
 *   nothing in it can be tabbed into or announced. It is clipped while
 *   closed and while animating, and not once open (a menu inside may then
 *   overflow it). `motion-reduce` turns the transition off.
 *   `closedClassName` is added while closed (a negative margin that
 *   cancels the parent's gap around a zero-height block).
 * - **React Native:** an unmeasured height cannot be animated, so the block
 *   fades and slides in over the same time (`Animated`, on the JS driver)
 *   and is unmounted once the fade out has finished.
 *
 * @example
 * ```tsx
 * <Reveal open={advanced} contentClassName="flex flex-col gap-4">
 *   <AdvancedFields />
 * </Reveal>
 * ```
 */
export interface RevealProps {
  /** Whether the block is showing. */
  open: boolean;
  children: React.ReactNode;
  /** Announces the block as a named group while it shows. */
  role?: 'group' | 'region';
  'aria-label'?: string;
  className?: string;
  /** Classes of the box around the children (its layout: a column, a gap). */
  contentClassName?: string;
  /** Web: added while closed. React Native unmounts the block and ignores it. */
  closedClassName?: string;
  /** The animation's length in milliseconds. Default 200. */
  durationMs?: number;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

export const Reveal: React.FC<RevealProps> = ({
  open,
  children,
  role,
  'aria-label': ariaLabel,
  className,
  contentClassName,
  closedClassName,
  durationMs = 200,
  testID,
}) => {
  // Clipped while closed and while animating, not once open.
  const [clipping, setClipping] = useState(true);
  useEffect(() => {
    if (!open) {
      setClipping(true);
      return undefined;
    }
    const timer = setTimeout(() => setClipping(false), durationMs);
    return () => clearTimeout(timer);
  }, [open, durationMs]);

  return (
    <div
      role={role}
      aria-label={ariaLabel}
      aria-hidden={!open}
      inert={!open}
      data-testid={testID}
      data-state={open ? 'open' : 'closed'}
      style={{ transitionDuration: `${durationMs}ms` }}
      className={cn(
        'grid transition-[grid-template-rows,opacity,margin] ease-out',
        'motion-reduce:transition-none',
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        className,
        !open && closedClassName
      )}
    >
      <div
        className={cn(
          'min-h-0',
          clipping && 'overflow-hidden',
          contentClassName
        )}
      >
        {children}
      </div>
    </div>
  );
};

Reveal.displayName = 'Reveal';

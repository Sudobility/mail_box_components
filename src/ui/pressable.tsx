import React from 'react';
import { cn } from '../lib/utils';

/**
 * Pressable: an unstyled pressable container.
 *
 * A layout primitive of `@sudobility/ui` (plan `ui.md`, phase 1b), for a
 * card, row or tile that responds to a press without looking like a button.
 * A real `<button type="button">` (keyboard focus, Enter/Space, the
 * accessibility role) with the browser's button styling removed; its
 * children lay out as a column, as a React Native `Pressable`'s do. The React
 * Native twin in `@sudobility/components-rn` takes the same props.
 *
 * @example
 * ```tsx
 * <Pressable label="Open settings" onClick={open} className="rounded-lg p-3">
 *   <Text>Settings</Text>
 * </Pressable>
 * ```
 */
export interface PressableProps {
  children?: React.ReactNode;
  className?: string;
  /** Called on a press (click, Enter or Space). */
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  onPointerDown?: React.PointerEventHandler<HTMLButtonElement>;
  onPointerUp?: React.PointerEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  /** The accessible name, when the children do not say it. */
  label?: string;
  id?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

export const Pressable = React.forwardRef<HTMLButtonElement, PressableProps>(
  ({ className, label, testID, disabled, ...props }, ref) => (
    <button
      ref={ref}
      type='button'
      aria-label={label}
      data-testid={testID}
      disabled={disabled}
      className={cn(
        'flex flex-col appearance-none border-0 bg-transparent p-0 text-left text-inherit',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        className
      )}
      {...props}
    />
  )
);
Pressable.displayName = 'Pressable';

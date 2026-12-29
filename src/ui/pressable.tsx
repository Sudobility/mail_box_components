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
 * With `href` it is a link instead: an `<a href>` with the same look and
 * press handling, so middle-click, open-in-new-tab and copy-link work, and
 * `onClick`'s `e.preventDefault()` cancels the navigation as on any anchor.
 * (React Native opens the URL after `onClick` unless it was prevented.)
 *
 * @example
 * ```tsx
 * <Pressable label="Open settings" onClick={open} className="rounded-lg p-3">
 *   <Text>Settings</Text>
 * </Pressable>
 * <Pressable href="/docs" className="rounded-lg p-3">
 *   <Text>Docs</Text>
 * </Pressable>
 * ```
 */

/** The roles a `Pressable` can announce, on both platforms. */
export type PressableRole =
  | 'button'
  | 'link'
  | 'checkbox'
  | 'switch'
  | 'tab'
  | 'menuitem'
  | 'option'
  | 'radio'
  | 'none';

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
  /** The accessible name, under its ARIA name (`label` wins if both). */
  'aria-label'?: string;
  /**
   * The role announced, when it is not `button` (or `link` with `href`):
   * a selectable tile is a `tab` or `option`, a toggling row a `switch`.
   */
  role?: PressableRole;
  /**
   * Makes it a link: renders an `<a href>`. A disabled link has no `href`.
   */
  href?: string;
  /** With `href`: where the link opens (`'_blank'`: a new tab). Web only. */
  target?: '_blank' | '_self' | '_parent' | '_top';
  id?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

const baseClass =
  'flex flex-col appearance-none border-0 bg-transparent p-0 text-left text-inherit';

export const Pressable = React.forwardRef<HTMLButtonElement, PressableProps>(
  (
    {
      className,
      label,
      'aria-label': ariaLabel,
      role,
      href,
      target,
      testID,
      disabled,
      ...props
    },
    ref
  ) => {
    const classes = cn(
      baseClass,
      disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
      className
    );
    if (href !== undefined) {
      const { onClick, onPointerDown, onPointerUp, ...rest } = props;
      return (
        <a
          ref={ref as unknown as React.Ref<HTMLAnchorElement>}
          href={disabled ? undefined : href}
          target={target}
          rel={target === '_blank' ? 'noopener noreferrer' : undefined}
          role={role === 'link' ? undefined : role}
          aria-label={label ?? ariaLabel}
          aria-disabled={disabled || undefined}
          data-testid={testID}
          className={cn(
            classes,
            'no-underline',
            disabled && 'pointer-events-none'
          )}
          onClick={
            disabled
              ? undefined
              : (onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>)
          }
          onPointerDown={
            onPointerDown as unknown as React.PointerEventHandler<HTMLAnchorElement>
          }
          onPointerUp={
            onPointerUp as unknown as React.PointerEventHandler<HTMLAnchorElement>
          }
          {...rest}
        />
      );
    }
    return (
      <button
        ref={ref}
        type='button'
        role={role === 'button' ? undefined : role}
        aria-label={label ?? ariaLabel}
        data-testid={testID}
        disabled={disabled}
        className={classes}
        {...props}
      />
    );
  }
);
Pressable.displayName = 'Pressable';

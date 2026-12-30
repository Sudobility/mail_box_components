import React from 'react';
import { cn } from '../lib/utils';
import {
  dataAttributes,
  dynamicCss,
  type DataAttributes,
  type DynamicStyle,
  type PressModifiers,
} from '../lib/element-props';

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
  /**
   * A long press. A touch gesture of React Native; the web has none, so the
   * prop is accepted and ignored here, and a web screen offers the same
   * action another way (a button, a menu).
   */
  onLongPress?: () => void;
  /**
   * A toggle and whether it is on (`aria-pressed`). React Native reports it
   * as the selected accessibility state.
   */
  'aria-pressed'?: boolean;
  /** Whether it is the selected one of a set (a `tab`, an `option`). */
  'aria-selected'?: boolean;
  /** Whether it is checked (a `checkbox`, `radio` or `switch`). */
  'aria-checked'?: boolean;
  /** The browser's own tooltip. React Native has none and ignores it. */
  title?: string;
  /**
   * React Native: the opacity while the area is touched (1: no dimming).
   * The web has hover and focus styles instead and ignores it.
   */
  activeOpacity?: number;
  /**
   * Leaves keyboard focus where it is when pressed with a pointer (the mouse
   * down's default is prevented), so a toolbar button does not take the
   * caret out of an editor. React Native presses never move focus.
   */
  keepFocus?: boolean;
  /** The button's form type. React Native has no forms and ignores it. */
  type?: 'button' | 'submit' | 'reset';
  /** Whether what it controls (a menu, a panel) is showing. */
  'aria-expanded'?: boolean;
  /** That it opens a popup, and which kind. React Native ignores it. */
  'aria-haspopup'?: boolean | 'menu' | 'listbox' | 'dialog';
  /** Web only: the id of what it controls. */
  'aria-controls'?: string;
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
  /**
   * React Native: extends the touch area this many points past each edge.
   * The web sizes its target with padding and ignores it.
   */
  hitSlop?: number;
  /**
   * A pointer over it or not (`mouseenter` / `mouseleave`). React Native:
   * macOS and Windows only; a touch screen has no hover.
   */
  onHoverChange?: (hovered: boolean) => void;
  /**
   * Whether a disabled pressable is dimmed (half opacity). Default true;
   * `false` leaves the look to `className`.
   */
  dimDisabled?: boolean;
  /** A double click. React Native: macOS and Windows only. */
  onDoubleClick?: () => void;
  /** Work is under way (`aria-busy`; React Native: the busy state). */
  'aria-busy'?: boolean;
  /**
   * A longer description read after the name (`aria-description`; React
   * Native: the accessibility hint).
   */
  'aria-description'?: string;
  /**
   * React Native on Android: the system's borderless ripple while touched
   * (an icon button's). Other platforms ignore it.
   */
  ripple?: boolean;
  /**
   * The pointer that went down was taken away (`pointercancel`: the browser
   * took the touch for a pan; React Native: the press was terminated
   * without a release, where the platform says so). `onPointerUp` is not
   * called for it. The event carries the modifier keys held at that
   * moment (all false where the platform does not say).
   */
  onPointerCancel?: (event: PressModifiers) => void;
  /**
   * Captures the pointer when it goes down, so `onPointerUp` /
   * `onPointerCancel` arrive even when it leaves the element before
   * lifting, and a touch on it never pans the page (`touch-action: none`).
   * React Native's press-out always arrives: ignored there.
   */
  capturePointer?: boolean;
  /**
   * `'div'`: not a `<button>` but a `role="button"` element that takes no
   * keyboard focus and is not a tab stop (one of many keys of a piano);
   * `disabled` is then `aria-disabled` and the handlers are not called.
   * Default `'button'`. Ignored with `href` and on React Native.
   */
  as?: 'button' | 'div';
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
      // React Native only: see the props' comments.
      onLongPress: _onLongPress,
      activeOpacity: _activeOpacity,
      keepFocus = false,
      type = 'button',
      data,
      dynamicStyle,
      hitSlop: _hitSlop,
      onHoverChange,
      dimDisabled = true,
      onDoubleClick,
      'aria-description': ariaDescription,
      ripple: _ripple,
      onPointerCancel,
      capturePointer = false,
      as = 'button',
      ...own
    },
    ref
  ) => {
    const { onPointerDown: ownPointerDown } = own;
    const props = {
      ...own,
      ...(ariaDescription !== undefined
        ? { 'aria-description': ariaDescription }
        : {}),
      ...(onPointerCancel
        ? {
            onPointerCancel: (event: React.PointerEvent<HTMLElement>) =>
              onPointerCancel({
                shiftKey: event.shiftKey,
                altKey: event.altKey,
                ctrlKey: event.ctrlKey,
                metaKey: event.metaKey,
              }),
          }
        : {}),
      ...(capturePointer
        ? {
            onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
              // An enhancement, not a precondition: it throws for a pointer
              // the browser no longer considers active.
              try {
                event.currentTarget.setPointerCapture?.(event.pointerId);
              } catch {
                // The press is still reported.
              }
              ownPointerDown?.(event);
            },
          }
        : {}),
      ...(onHoverChange
        ? {
            onMouseEnter: () => onHoverChange(true),
            onMouseLeave: () => onHoverChange(false),
          }
        : {}),
      ...(onDoubleClick ? { onDoubleClick: () => onDoubleClick() } : {}),
      ...dataAttributes(data),
      style: capturePointer
        ? { ...dynamicCss(dynamicStyle), touchAction: 'none' as const }
        : dynamicCss(dynamicStyle),
      ...(keepFocus
        ? { onMouseDown: (event: React.MouseEvent) => event.preventDefault() }
        : {}),
    };
    const classes = cn(
      baseClass,
      disabled
        ? cn('cursor-not-allowed', dimDisabled && 'opacity-50')
        : 'cursor-pointer',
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
    if (as === 'div') {
      const {
        onClick,
        onPointerDown,
        onPointerUp,
        onPointerCancel: cancel,
        ...rest
      } = props as typeof props & {
        onPointerCancel?: React.PointerEventHandler<HTMLElement>;
      };
      const live = <T,>(handler: T): T | undefined =>
        disabled ? undefined : handler;
      return (
        <div
          ref={ref as unknown as React.Ref<HTMLDivElement>}
          role={role ?? 'button'}
          aria-label={label ?? ariaLabel}
          aria-disabled={disabled || undefined}
          data-testid={testID}
          className={classes}
          {...(rest as React.HTMLAttributes<HTMLDivElement>)}
          onClick={live(
            onClick as unknown as React.MouseEventHandler<HTMLDivElement>
          )}
          onPointerDown={live(
            onPointerDown as unknown as React.PointerEventHandler<HTMLDivElement>
          )}
          onPointerUp={live(
            onPointerUp as unknown as React.PointerEventHandler<HTMLDivElement>
          )}
          onPointerCancel={live(cancel)}
        />
      );
    }
    return (
      <button
        ref={ref}
        type={type}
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

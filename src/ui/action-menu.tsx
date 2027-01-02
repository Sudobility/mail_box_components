import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../lib/utils';
import {
  elementOf,
  type ElementBox,
  type ElementHandle,
  type WindowPoint,
} from '../lib/element-props';

/**
 * ActionMenu: a short list of actions on one thing (a row's long-press or
 * "more" menu), opened and closed by the caller.
 *
 * On the web it is a menu in a small dialog over the page: the title, one
 * `menuitem` button per action (a destructive one in the theme's destructive
 * colour) and a Cancel button. Escape (from anywhere on the page while the
 * menu is open), Cancel and a click outside close it; choosing an action
 * closes it (`onClose('select')`) and then runs the
 * action. The arrow keys move
 * between the actions and focus starts on the first. The React Native twin
 * in `@sudobility/components-rn` shows the system's own alert sheet.
 *
 * @example
 * ```tsx
 * <ActionMenu
 *   open={menuFor !== null}
 *   onClose={() => setMenuFor(null)}
 *   title={row.name}
 *   items={[
 *     { label: 'Edit', onClick: edit },
 *     { label: 'Delete', onClick: remove, destructive: true },
 *   ]}
 *   cancelLabel="Cancel"
 * />
 * ```
 */

/** One action of an `ActionMenu`. */
export interface ActionMenuItem {
  label: string;
  /** Runs after the menu has closed. */
  onClick: () => void;
  /** Drawn as a destructive action. */
  destructive?: boolean;
  disabled?: boolean;
  /** The entry's test id (web: `data-testid`; the system alert has none). */
  testID?: string;
  /** The current choice of a set, marked with a tick. */
  selected?: boolean;
}

/** One entry handed to a registered `MenuPresenter`. */
export interface MenuPresenterItem {
  label: string;
  selected: boolean;
  disabled: boolean;
}

/**
 * An app's own way to show an anchored menu (macOS: the operating system's
 * pop-up menu): resolves the index of the chosen entry, or `null` when the
 * menu was dismissed.
 */
export type MenuPresenter = (
  items: MenuPresenterItem[],
  at: WindowPoint,
  /** The window box of the element the menu was opened against. */
  anchor: ElementBox
) => Promise<number | null>;

/**
 * Why an `ActionMenu` closed: an entry was chosen (`'select'`: its
 * `onClick` follows), the Cancel entry, Escape (web; React Native: the
 * back button), or a press outside it.
 */
export type ActionMenuCloseReason = 'select' | 'cancel' | 'escape' | 'outside';

/**
 * Registers the app's menu presenter. React Native's `ActionMenu` uses it
 * for a menu with an element `anchor`; the web draws its own panel and
 * never calls it (accepted so one registration line serves both).
 */
export function setMenuPresenter(_presenter: MenuPresenter | null): void {
  // The web's panel is the menu.
}

export interface ActionMenuProps {
  /** Whether the menu is showing. */
  open: boolean;
  /**
   * Called when the menu closes, with why: Cancel, Escape, outside, or an
   * action (`'select'`, before the action's own `onClick`).
   */
  onClose: (reason: ActionMenuCloseReason) => void;
  /** What the actions are about (the row's name): the drawn heading. */
  title?: string;
  /**
   * The menu's accessible name, without a drawn heading. Default: `title`.
   * React Native: the drawn card's accessible name.
   */
  'aria-label'?: string;
  /**
   * `'compact'`: rows of a pointer's context menu (less padding) instead of
   * a touch sheet's. Default `'comfortable'`. React Native: the drawn
   * card's rows keep the minimum touch target and ignore it.
   */
  density?: 'comfortable' | 'compact';
  /** Classes added to every entry (web; React Native: the drawn card's). */
  itemClassName?: string;
  /**
   * With an `anchor` on the web: a press outside the menu closes it **and**
   * reaches what is under it (a click lands on its target; a right click
   * elsewhere closes this menu and opens that target's). Without it the
   * press is taken by the menu's backdrop. React Native's menu is modal
   * and ignores it.
   */
  passThrough?: boolean;
  items: ActionMenuItem[];
  /** The Cancel entry's label. Default `'Cancel'`. */
  cancelLabel?: string;
  /** Classes of the menu's panel. */
  className?: string;
  /**
   * Opens the menu at a place instead of centred over a dimmed page: a
   * window point (a right click's position: the panel's top-left corner is
   * put there) or the `handle` ref of a `Box` (the panel opens under that
   * element, at its left edge). The panel is kept inside the window, the
   * page is not dimmed, and there is no Cancel entry unless `cancelLabel`
   * is given. React Native shows the system's sheet wherever the system
   * puts it and ignores the anchor.
   */
  anchor?: WindowPoint | React.RefObject<ElementHandle | null>;
  /**
   * With an element `anchor`: the side of the element the menu opens on
   * (default `'below'`) and the edge it lines up with (default `'start'`).
   */
  placement?: 'below' | 'above';
  align?: 'start' | 'end';
  /**
   * A registered `MenuPresenter` failed to show the menu (React Native);
   * `onClose` follows. The web never calls it.
   */
  onPresenterError?: () => void;
  /** What the entries act on, said before them (under the title). */
  subject?: string;
  /** A closing line under the entries. */
  hint?: string;
  /** The menu panel's test id. React Native: the system alert has none. */
  testID?: string;
  /**
   * Where Escape is heard on the web. `'document'` (default): anywhere on
   * the page while the menu is open, wherever focus is (a menu opened from
   * a canvas or by a pass-through press keeps closing on Escape); the key
   * goes no further. `'menu'`: only while focus is inside the menu, as
   * before 5.3.91. React Native's menu is modal (the back button closes
   * it) and ignores it.
   */
  escapeScope?: 'document' | 'menu';
}

export const ActionMenu: React.FC<ActionMenuProps> = ({
  open,
  onClose,
  title,
  items,
  cancelLabel: cancelLabelProp,
  className,
  anchor,
  testID,
  subject,
  hint,
  placement = 'below',
  align = 'start',
  'aria-label': ariaLabel,
  density = 'comfortable',
  itemClassName,
  passThrough = false,
  escapeScope = 'document',
}) => {
  const panel = useRef<HTMLDivElement>(null);
  const cancelLabel = cancelLabelProp ?? (anchor ? undefined : 'Cancel');
  // An anchored panel is moved back inside the window once it has a size.
  const [placed, setPlaced] = useState<WindowPoint | null>(null);
  const pointAnchor = anchor && 'x' in anchor ? anchor : undefined;
  const elementAnchor = anchor && 'current' in anchor ? anchor : undefined;
  const anchorX = pointAnchor?.x;
  const anchorY = pointAnchor?.y;
  useLayoutEffect(() => {
    if (!open) {
      setPlaced(null);
      return;
    }
    let x = anchorX;
    let y = anchorY;
    const rect = panel.current?.getBoundingClientRect();
    if (elementAnchor) {
      const box = elementOf(elementAnchor.current)?.getBoundingClientRect();
      x =
        align === 'end'
          ? (box?.right ?? 0) - (rect?.width ?? 0)
          : (box?.left ?? 0);
      y =
        placement === 'above'
          ? (box?.top ?? 0) - (rect?.height ?? 0) - 4
          : (box?.bottom ?? 0);
    }
    if (x === undefined || y === undefined) {
      setPlaced(null);
      return;
    }
    const margin = 8;
    setPlaced({
      x: Math.max(
        margin,
        Math.min(x, window.innerWidth - (rect?.width ?? 0) - margin)
      ),
      y: Math.max(
        margin,
        Math.min(y, window.innerHeight - (rect?.height ?? 0) - margin)
      ),
    });
  }, [open, anchorX, anchorY, elementAnchor, placement, align]);

  // Focus starts in the menu and goes back where it was on close.
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement as HTMLElement | null;
    const first = panel.current?.querySelector<HTMLElement>(
      'button:not([disabled])'
    );
    const menu = panel.current;
    first?.focus();
    return () => {
      // Not when focus has already gone somewhere else (a pass-through
      // press on another control).
      const now = document.activeElement;
      if (now && now !== document.body && !menu?.contains(now)) return;
      previous?.focus?.();
    };
  }, [open]);

  // Pass-through: the page stays live, so an outside press is heard on the
  // document (and goes on to its target) instead of landing on a backdrop.
  const through = passThrough && anchor !== undefined;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open || !through) return undefined;
    const outside = (event: Event) => {
      if (panel.current?.contains(event.target as Node | null)) return;
      closeRef.current('outside');
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('contextmenu', outside, true);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('contextmenu', outside, true);
    };
  }, [open, through]);

  // Escape closes an open menu wherever focus is. Heard first (capture) and
  // stopped, so what is under the menu (a dialog, the page's own shortcut)
  // does not also act on it, and the panel's handler does not close twice.
  useEffect(() => {
    if (!open || escapeScope !== 'document') return undefined;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.stopPropagation();
      closeRef.current('escape');
    };
    document.addEventListener('keydown', escape, true);
    return () => document.removeEventListener('keydown', escape, true);
  }, [open, escapeScope]);

  if (!open || typeof document === 'undefined') return null;

  const move = (step: number) => {
    const buttons = Array.from(
      panel.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ??
        []
    );
    if (buttons.length === 0) return;
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    buttons[(at + step + buttons.length) % buttons.length].focus();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose('escape');
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    }
  };

  const compact = density === 'compact';
  const itemClass = cn(
    'w-full cursor-pointer appearance-none border-0 bg-transparent text-left text-sm hover:bg-muted focus:bg-muted focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
    compact ? 'px-3 py-1.5' : 'px-4 py-3'
  );
  const inset = compact ? 'px-3' : 'px-4';

  return createPortal(
    <div
      data-slot='action-menu-backdrop'
      className={
        anchor
          ? 'fixed inset-0'
          : 'fixed inset-0 flex items-end justify-center bg-black/50 p-4 sm:items-center'
      }
      style={{
        zIndex: 1000000,
        ...(through ? { pointerEvents: 'none' as const } : {}),
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose('outside');
      }}
      onContextMenu={
        anchor
          ? event => {
              // A second right click outside closes this menu.
              if (event.target !== event.currentTarget) return;
              event.preventDefault();
              onClose('outside');
            }
          : undefined
      }
      onKeyDown={onKeyDown}
    >
      <div
        ref={panel}
        role='menu'
        aria-label={ariaLabel ?? title}
        data-testid={testID}
        className={cn(
          'overflow-hidden rounded-lg border border-border bg-card text-foreground shadow-lg',
          anchor ? 'absolute w-max min-w-40 max-w-xs' : 'w-full max-w-xs',
          className
        )}
        style={
          anchor
            ? {
                ...(through ? { pointerEvents: 'auto' as const } : {}),
                left: (placed ?? pointAnchor ?? { x: 0, y: 0 }).x,
                top: (placed ?? pointAnchor ?? { x: 0, y: 0 }).y,
                // An element's place is known only once measured.
                visibility:
                  placed || pointAnchor ? undefined : ('hidden' as const),
              }
            : undefined
        }
      >
        {title ? (
          <div
            className={cn(
              'border-b border-border text-sm font-semibold text-foreground',
              compact ? 'px-3 py-1.5' : 'px-4 py-3'
            )}
          >
            {title}
          </div>
        ) : null}
        {subject ? (
          <div
            className={cn(
              'pb-1 pt-2 text-xs font-medium text-muted-foreground',
              inset
            )}
          >
            {subject}
          </div>
        ) : null}
        {items.map((item, index) => (
          <button
            key={`${index}-${item.label}`}
            type='button'
            role={item.selected === undefined ? 'menuitem' : 'menuitemradio'}
            aria-checked={item.selected}
            disabled={item.disabled}
            data-testid={item.testID}
            className={cn(
              itemClass,
              item.destructive ? 'text-destructive' : 'text-foreground',
              itemClassName
            )}
            onClick={() => {
              onClose('select');
              item.onClick();
            }}
          >
            {item.label}
            {item.selected ? (
              <span aria-hidden='true' className='float-right text-primary'>
                ✓
              </span>
            ) : null}
          </button>
        ))}
        {hint ? (
          <div className={cn('pb-2 pt-1 text-xs text-muted-foreground', inset)}>
            {hint}
          </div>
        ) : null}
        {cancelLabel !== undefined ? (
          <button
            type='button'
            className={cn(
              itemClass,
              'border-t border-border text-muted-foreground',
              itemClassName
            )}
            onClick={() => onClose('cancel')}
          >
            {cancelLabel}
          </button>
        ) : null}
      </div>
    </div>,
    document.body
  );
};
ActionMenu.displayName = 'ActionMenu';

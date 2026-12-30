/**
 * Keyboard shortcuts: `useKeyboardShortcut`, `KeyboardShortcutRoot`,
 * `matchesShortcut`.
 *
 * The same names, with the same signatures, are exported by
 * `@sudobility/components-rn` (`src/lib/keyboard-shortcut.tsx`), so code
 * shared through `@sudobility/ui/components` registers a shortcut without a
 * platform file. The combo syntax and the matching rules are in
 * `keyboard-shortcut.shared.ts`.
 *
 * What each does here, on web:
 * - `useKeyboardShortcut(combo, handler, options)` listens for `keydown` on
 *   `document` while mounted and `enabled`. Keys typed into an `<input>`,
 *   `<textarea>`, `<select>` or a contenteditable element are ignored unless
 *   `allowInInputs`. A matching event is `preventDefault()`ed before the
 *   handler unless `preventDefault: false`. Key repeats fire the handler too.
 * - `KeyboardShortcutRoot` renders its children and nothing else (a
 *   fragment). It exists because React Native needs a view to capture keys;
 *   shared code wraps its app or screen in it on both platforms.
 * - `matchesShortcut(combo, event)` is the pure test; `mod` is Cmd on Apple
 *   platforms (from `navigator`), Ctrl elsewhere.
 *
 * On React Native the hook works on macOS and Windows with a hardware
 * keyboard, inside a `KeyboardShortcutRoot`, and does nothing on iOS and
 * Android.
 */
import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import {
  matchesParsedShortcut,
  parseShortcut,
  type KeyEventLike,
  type KeyboardShortcutEvent,
  type KeyboardShortcutOptions,
  type MatchShortcutOptions,
} from './keyboard-shortcut.shared';

export type {
  KeyEventLike,
  KeyboardShortcutEvent,
  KeyboardShortcutOptions,
  MatchShortcutOptions,
} from './keyboard-shortcut.shared';

export interface KeyboardShortcutRootProps {
  children?: ReactNode;
}

/** Whether `mod` means Cmd here: an Apple platform, by `navigator`. */
const isMac = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const platform =
    (navigator as { userAgentData?: { platform?: string } }).userAgentData
      ?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    '';
  return /mac|iphone|ipad|ipod/i.test(platform);
};

/**
 * Whether a key event is the combo (`'mod+k'`, `'shift+/'`, `'Escape'`).
 * False for a malformed combo.
 */
export function matchesShortcut(
  combo: string,
  event: KeyEventLike,
  options: MatchShortcutOptions = {}
): boolean {
  const parsed = parseShortcut(combo);
  if (!parsed) return false;
  return matchesParsedShortcut(parsed, event, options.mac ?? isMac());
}

const isEditable = (target: unknown): boolean => {
  const element = target as HTMLElement | null;
  if (!element || typeof element.tagName !== 'string') return false;
  const tag = element.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (element.isContentEditable) return true;
  // jsdom has no `isContentEditable`; the attribute says the same.
  const editable = element.closest?.('[contenteditable]');
  return (
    !!editable &&
    editable.getAttribute('contenteditable')?.toLowerCase() !== 'false'
  );
};

/**
 * Calls `handler` when the combo is pressed. Web: a `keydown` listener on
 * `document` (see the file header for the rules and for React Native).
 */
export function useKeyboardShortcut(
  combo: string,
  handler: (event: KeyboardShortcutEvent) => void,
  options: KeyboardShortcutOptions = {}
): void {
  const {
    enabled = true,
    allowInInputs = false,
    preventDefault = true,
  } = options;
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;
    const parsed = parseShortcut(combo);
    if (!parsed) return;
    const listener = (event: KeyboardEvent) => {
      if (!matchesParsedShortcut(parsed, event, isMac())) return;
      if (!allowInInputs && isEditable(event.target)) return;
      if (preventDefault) event.preventDefault();
      handlerRef.current({
        key: event.key,
        code: event.code ?? '',
        metaKey: event.metaKey,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        combo,
        preventDefault: () => event.preventDefault(),
      });
    };
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, [combo, enabled, allowInInputs, preventDefault]);
}

/**
 * Wraps the part of the app whose shortcuts should work. Web: only renders
 * its children (the hook listens on `document`). React Native: the view that
 * captures hardware key events on macOS and Windows.
 */
export function KeyboardShortcutRoot({
  children,
}: KeyboardShortcutRootProps): ReactNode {
  return <Fragment>{children}</Fragment>;
}
KeyboardShortcutRoot.displayName = 'KeyboardShortcutRoot';

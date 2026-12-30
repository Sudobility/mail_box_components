import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  KeyboardShortcutRoot,
  matchesShortcut,
  useKeyboardShortcut,
  type KeyboardShortcutEvent,
  type KeyboardShortcutOptions,
} from '../lib/keyboard-shortcut';
import {
  parseShortcut,
  shortcutKeyCode,
} from '../lib/keyboard-shortcut.shared';

const mac = { mac: true };
const pc = { mac: false };

describe('parseShortcut', () => {
  it('parses modifiers, aliases and the key', () => {
    expect(parseShortcut('Mod+K')).toEqual({
      key: 'k',
      mod: true,
      meta: false,
      ctrl: false,
      alt: false,
      shift: false,
    });
    expect(parseShortcut('cmd+option+shift+Esc')).toMatchObject({
      key: 'escape',
      meta: true,
      alt: true,
      shift: true,
    });
    expect(parseShortcut('control+space')?.key).toBe(' ');
    expect(parseShortcut('up')?.key).toBe('arrowup');
  });

  it('takes the plus key', () => {
    expect(parseShortcut('+')?.key).toBe('+');
    expect(parseShortcut('mod++')).toMatchObject({ key: '+', mod: true });
    expect(parseShortcut('mod+plus')?.key).toBe('+');
  });

  it('refuses a malformed combo', () => {
    expect(parseShortcut('')).toBeNull();
    expect(parseShortcut('  ')).toBeNull();
    expect(parseShortcut('mod+')).toBeNull();
    expect(parseShortcut('hyper+k')).toBeNull();
    expect(parseShortcut('k+mod')).toBeNull();
  });

  it('knows the physical key of a character', () => {
    expect(shortcutKeyCode('k')).toBe('KeyK');
    expect(shortcutKeyCode('7')).toBe('Digit7');
    expect(shortcutKeyCode('/')).toBe('Slash');
    expect(shortcutKeyCode('escape')).toBe('Escape');
    expect(shortcutKeyCode('?')).toBeUndefined();
  });
});

describe('matchesShortcut', () => {
  it('resolves mod to Cmd on a Mac and Ctrl elsewhere', () => {
    expect(matchesShortcut('mod+k', { key: 'k', metaKey: true }, mac)).toBe(
      true
    );
    expect(matchesShortcut('mod+k', { key: 'k', ctrlKey: true }, mac)).toBe(
      false
    );
    expect(matchesShortcut('mod+k', { key: 'k', ctrlKey: true }, pc)).toBe(
      true
    );
    expect(matchesShortcut('mod+k', { key: 'k', metaKey: true }, pc)).toBe(
      false
    );
  });

  it('requires the modifiers exactly', () => {
    expect(matchesShortcut('k', { key: 'k' }, pc)).toBe(true);
    expect(matchesShortcut('k', { key: 'k', ctrlKey: true }, pc)).toBe(false);
    expect(matchesShortcut('k', { key: 'k', altKey: true }, pc)).toBe(false);
    expect(matchesShortcut('k', { key: 'K', shiftKey: true }, pc)).toBe(false);
    expect(
      matchesShortcut('mod+k', { key: 'k', ctrlKey: true, altKey: true }, pc)
    ).toBe(false);
    expect(
      matchesShortcut(
        'ctrl+alt+Delete',
        { key: 'Delete', ctrlKey: true, altKey: true },
        pc
      )
    ).toBe(true);
  });

  it('matches letters whatever their case', () => {
    expect(
      matchesShortcut(
        'mod+shift+p',
        { key: 'P', ctrlKey: true, shiftKey: true },
        pc
      )
    ).toBe(true);
    expect(matchesShortcut('K', { key: 'k' }, pc)).toBe(true);
  });

  it('matches named keys and their aliases', () => {
    expect(matchesShortcut('Escape', { key: 'Escape' }, pc)).toBe(true);
    expect(matchesShortcut('esc', { key: 'Escape' }, pc)).toBe(true);
    expect(matchesShortcut('Escape', { key: 'Enter' }, pc)).toBe(false);
    expect(matchesShortcut('space', { key: ' ' }, pc)).toBe(true);
    expect(matchesShortcut('shift+Enter', { key: 'Enter' }, pc)).toBe(false);
    expect(
      matchesShortcut('shift+Enter', { key: 'Enter', shiftKey: true }, pc)
    ).toBe(true);
    expect(matchesShortcut('left', { key: 'ArrowLeft' }, pc)).toBe(true);
  });

  it('matches shift+/ as the ? it arrives as', () => {
    expect(matchesShortcut('shift+/', { key: '?', shiftKey: true }, pc)).toBe(
      true
    );
    expect(matchesShortcut('shift+/', { key: '/', shiftKey: true }, pc)).toBe(
      true
    );
    expect(matchesShortcut('shift+/', { key: '/' }, pc)).toBe(false);
    expect(matchesShortcut('shift+1', { key: '!', shiftKey: true }, pc)).toBe(
      true
    );
  });

  it('does not compare Shift for a symbol combo that names none', () => {
    expect(matchesShortcut('?', { key: '?', shiftKey: true }, pc)).toBe(true);
    expect(matchesShortcut('?', { key: '?' }, pc)).toBe(true);
    expect(matchesShortcut('/', { key: '/' }, pc)).toBe(true);
    expect(matchesShortcut('/', { key: '?', shiftKey: true }, pc)).toBe(false);
    expect(
      matchesShortcut('mod+/', { key: '/', metaKey: true, shiftKey: true }, mac)
    ).toBe(true);
  });

  it('falls back to the physical key only when the key is unusable', () => {
    // Option+K on a Mac types a ring.
    expect(
      matchesShortcut('alt+k', { key: '˚', code: 'KeyK', altKey: true }, mac)
    ).toBe(true);
    // react-native-windows reports punctuation as Unidentified.
    expect(
      matchesShortcut(
        'shift+/',
        { key: 'Unidentified', code: 'Slash', shiftKey: true },
        pc
      )
    ).toBe(true);
    expect(
      matchesShortcut(
        '?',
        { key: 'Unidentified', code: 'Slash', shiftKey: true },
        pc
      )
    ).toBe(true);
    expect(
      matchesShortcut('?', { key: 'Unidentified', code: 'Slash' }, pc)
    ).toBe(false);
    expect(matchesShortcut('k', { code: 'KeyK' }, pc)).toBe(true);
    // AZERTY: the A key sits where Q is; Cmd+A must not fire mod+q.
    expect(
      matchesShortcut('mod+q', { key: 'a', code: 'KeyQ', metaKey: true }, mac)
    ).toBe(false);
  });

  it('is false for a malformed combo or an empty event', () => {
    expect(matchesShortcut('mod+', { key: 'k' }, pc)).toBe(false);
    expect(matchesShortcut('k', {}, pc)).toBe(false);
  });

  it('reads the platform when not told', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' });
    expect(matchesShortcut('mod+k', { key: 'k', metaKey: true })).toBe(true);
    vi.stubGlobal('navigator', { platform: 'Win32' });
    expect(matchesShortcut('mod+k', { key: 'k', ctrlKey: true })).toBe(true);
    vi.unstubAllGlobals();
  });
});

function Shortcut({
  combo,
  handler,
  options,
}: {
  combo: string;
  handler: (event: KeyboardShortcutEvent) => void;
  options?: KeyboardShortcutOptions;
}) {
  useKeyboardShortcut(combo, handler, options);
  return (
    <KeyboardShortcutRoot>
      <input data-testid='input' />
      <div data-testid='editable' contentEditable />
      <button data-testid='button'>b</button>
    </KeyboardShortcutRoot>
  );
}

describe('useKeyboardShortcut', () => {
  it('calls the handler for the combo on document, default prevented', () => {
    const handler = vi.fn();
    render(<Shortcut combo='ctrl+k' handler={handler} />);
    const delivered = fireEvent.keyDown(document.body, {
      key: 'k',
      code: 'KeyK',
      ctrlKey: true,
    });
    expect(delivered).toBe(false);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0]).toMatchObject({
      key: 'k',
      code: 'KeyK',
      ctrlKey: true,
      metaKey: false,
      combo: 'ctrl+k',
    });
    fireEvent.keyDown(document.body, { key: 'j', ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('leaves the default alone with preventDefault false', () => {
    const handler = vi.fn((event: KeyboardShortcutEvent) => {
      expect(typeof event.preventDefault).toBe('function');
    });
    render(
      <Shortcut
        combo='Escape'
        handler={handler}
        options={{ preventDefault: false }}
      />
    );
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('ignores typing in fields unless allowInInputs', () => {
    const handler = vi.fn();
    const { getByTestId, rerender } = render(
      <Shortcut combo='k' handler={handler} />
    );
    fireEvent.keyDown(getByTestId('input'), { key: 'k' });
    fireEvent.keyDown(getByTestId('editable'), { key: 'k' });
    expect(handler).not.toHaveBeenCalled();
    fireEvent.keyDown(getByTestId('button'), { key: 'k' });
    expect(handler).toHaveBeenCalledTimes(1);

    rerender(
      <Shortcut combo='k' handler={handler} options={{ allowInInputs: true }} />
    );
    fireEvent.keyDown(getByTestId('input'), { key: 'k' });
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('stops listening when disabled and when unmounted', () => {
    const handler = vi.fn();
    const { rerender, unmount } = render(
      <Shortcut combo='k' handler={handler} options={{ enabled: false }} />
    );
    fireEvent.keyDown(document.body, { key: 'k' });
    expect(handler).not.toHaveBeenCalled();
    rerender(<Shortcut combo='k' handler={handler} />);
    fireEvent.keyDown(document.body, { key: 'k' });
    expect(handler).toHaveBeenCalledTimes(1);
    unmount();
    fireEvent.keyDown(document.body, { key: 'k' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('calls the latest handler without re-listening', () => {
    const first = vi.fn();
    const second = vi.fn();
    const add = vi.spyOn(document, 'addEventListener');
    const { rerender } = render(<Shortcut combo='k' handler={first} />);
    const listening = add.mock.calls.filter(c => c[0] === 'keydown').length;
    rerender(<Shortcut combo='k' handler={second} />);
    expect(add.mock.calls.filter(c => c[0] === 'keydown').length).toBe(
      listening
    );
    fireEvent.keyDown(document.body, { key: 'k' });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    add.mockRestore();
  });
});

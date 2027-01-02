/**
 * `ContentContainerStyle` taking each platform's style object, `CodeBlock`'s
 * check-mark timer, `ActionMenu` closing on Escape from anywhere, and the
 * accessible name of the wallet menu's trigger (what React Native matches).
 */
import type { CSSProperties } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthStatus, ChainType } from '@sudobility/types';
import { CodeBlock } from '../core/CodeBlock';
import { ContentLayout, type ContentContainerStyle } from '../layout';
import { ActionMenu, type ActionMenuCloseReason } from '../ui/action-menu';
import { WalletDropdownMenu } from '../web3';

describe('ContentContainerStyle', () => {
  it('takes CSSProperties and a React Native style interface', () => {
    const css: CSSProperties = { paddingBottom: 34, overflowY: 'auto' };
    // The shape of React Native's `ViewStyle`: an interface (no index
    // signature) whose values are not only strings and numbers.
    interface ViewStyleLike {
      paddingBottom?: number | string | null;
      transform?: readonly { translateY: number }[];
      shadowOffset?: { width: number; height: number };
    }
    const native: ViewStyleLike = {
      paddingBottom: 12,
      shadowOffset: { width: 0, height: 1 },
    };
    const styles: ContentContainerStyle[] = [
      css,
      native,
      { paddingBottom: 34 },
    ];
    expect(styles).toHaveLength(3);
    // @ts-expect-error a style is an object, not a class name
    const wrong: ContentContainerStyle = 'p-4';
    expect(wrong).toBe('p-4');

    render(
      <ContentLayout header={null} contentContainerStyle={css}>
        <span>Body</span>
      </ContentLayout>
    );
    const content = screen.getByText('Body').parentElement as HTMLElement;
    expect(content.style.paddingBottom).toBe('34px');
    expect(content.style.overflowY).toBe('auto');
  });
});

describe('CodeBlock check-mark timer', () => {
  afterEach(() => vi.useRealTimers());

  const setup = () => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn(async () => undefined) },
      configurable: true,
    });
    const onCopy = vi.fn();
    const view = render(
      <CodeBlock
        code='bun add x'
        testID='code'
        onCopy={onCopy}
        copyIcon={<span>COPY</span>}
        copiedIcon={<span>DONE</span>}
      />
    );
    const copy = async () => {
      fireEvent.click(screen.getByTestId('code-copy'));
      // The clipboard's promise.
      await act(async () => {
        await Promise.resolve();
      });
    };
    return { onCopy, copy, ...view };
  };

  it('shows the check mark for two seconds after a copy', async () => {
    const { copy } = setup();
    await copy();
    expect(screen.getByText('DONE')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(1999));
    expect(screen.getByText('DONE')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(1));
    expect(screen.getByText('COPY')).toBeTruthy();
  });

  it('restarts the two seconds on a second copy', async () => {
    const { copy, onCopy } = setup();
    await copy();
    act(() => void vi.advanceTimersByTime(1500));
    await copy();
    expect(onCopy).toHaveBeenCalledTimes(2);
    // 2 s after the first copy: the first timer must not clear the mark.
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByText('DONE')).toBeTruthy();
    expect(vi.getTimerCount()).toBe(1);
    // 2 s after the second copy.
    act(() => void vi.advanceTimersByTime(1400));
    expect(screen.getByText('COPY')).toBeTruthy();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('clears the timer on unmount', async () => {
    const { copy, unmount } = setup();
    await copy();
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('starts no timer when the copy resolves after unmount', async () => {
    const { unmount, onCopy } = setup();
    fireEvent.click(screen.getByTestId('code-copy'));
    unmount();
    await act(async () => {
      await Promise.resolve();
    });
    expect(vi.getTimerCount()).toBe(0);
    expect(onCopy).toHaveBeenCalledTimes(1);
  });
});

describe('ActionMenu Escape', () => {
  const setup = (props: Partial<Parameters<typeof ActionMenu>[0]> = {}) => {
    const onClose = vi.fn<(reason: ActionMenuCloseReason) => void>();
    const pageKey = vi.fn();
    const view = render(
      <div onKeyDown={pageKey}>
        <button type='button'>Elsewhere</button>
        <ActionMenu
          open
          onClose={onClose}
          anchor={{ x: 10, y: 10 }}
          items={[{ label: 'Edit', onClick: () => {} }]}
          {...props}
        />
      </div>
    );
    return { onClose, pageKey, ...view };
  };

  it('closes an anchored menu on Escape with focus outside it', () => {
    const { onClose } = setup();
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    elsewhere.focus();
    fireEvent.keyDown(elsewhere, { key: 'Escape' });
    expect(onClose.mock.calls).toEqual([['escape']]);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onClose.mock.calls).toEqual([['escape'], ['escape']]);
  });

  it('closes once, and keeps the key from what is under the menu', () => {
    const { onClose, pageKey } = setup();
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(onClose.mock.calls).toEqual([['escape']]);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Elsewhere' }), {
      key: 'Escape',
    });
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(pageKey).not.toHaveBeenCalled();
  });

  it('closes the centred menu and a pass-through menu the same way', () => {
    const centred = setup({ anchor: undefined });
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(centred.onClose.mock.calls).toEqual([['escape']]);
    centred.unmount();
    const through = setup({ passThrough: true });
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(through.onClose.mock.calls).toEqual([['escape']]);
  });

  it('leaves other keys alone and ignores a closed menu', () => {
    const { onClose, pageKey, rerender } = setup();
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    fireEvent.keyDown(elsewhere, { key: 'Enter' });
    expect(onClose).not.toHaveBeenCalled();
    expect(pageKey).toHaveBeenCalledTimes(1);
    rerender(
      <ActionMenu
        open={false}
        onClose={onClose}
        items={[{ label: 'Edit', onClick: () => {} }]}
      />
    );
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("escapeScope='menu' keeps Escape to the focused menu", () => {
    const { onClose, pageKey } = setup({ escapeScope: 'menu' });
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    fireEvent.keyDown(elsewhere, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(pageKey).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(onClose.mock.calls).toEqual([['escape']]);
  });

  it('stops listening once unmounted', () => {
    const { onClose, unmount } = setup();
    unmount();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('WalletDropdownMenu trigger', () => {
  const menu = (props: Partial<Parameters<typeof WalletDropdownMenu>[0]>) => (
    <WalletDropdownMenu
      walletAddress='0x1234567890abcdef1234567890abcdef12345678'
      authStatus={AuthStatus.VERIFIED}
      chainType={ChainType.EVM}
      menuItems={[]}
      {...props}
    />
  );

  // The name React Native's trigger is given too (its chain badge reads
  // `EVM` where this one reads `ETH`). The badges are inline, so the DOM's
  // name has no space between them; a browser lays them out as flex items.
  it('is named by what it shows: the wallet, its status and its chain', () => {
    const { unmount } = render(menu({}));
    expect(
      screen.getByRole('button', { name: /^0x1234\.\.\.5678 Verified ?ETH$/ })
    ).toBeTruthy();
    unmount();
    render(
      menu({
        displayName: 'alice.eth',
        statusLabels: { verified: 'Checked' },
        chainType: 'unknown',
      })
    );
    expect(
      screen.getByRole('button', { name: 'alice.eth Checked' })
    ).toBeTruthy();
  });
});

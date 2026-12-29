import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  canCopyText,
  canShare,
  copyText,
  openUrl,
  shareContent,
} from '../lib/platform-services';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('openUrl', () => {
  it('opens a new tab without an opener by default', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    await openUrl('https://example.com/a');
    expect(open).toHaveBeenCalledWith(
      'https://example.com/a',
      '_blank',
      'noopener,noreferrer'
    );
  });

  it('downloads through an anchor with the download attribute', async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.hasAttribute('download')).toBe(true);
        expect(this.href).toBe('https://example.com/plugin.zip');
      });
    await openUrl('https://example.com/plugin.zip', { download: true });
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a[download]')).toBeNull();
  });
});

describe('copyText', () => {
  it('writes through the Clipboard API', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(canCopyText()).toBe(true);
    await copyText('hello');
    expect(writeText).toHaveBeenCalledWith('hello');
  });

  it('rejects without a clipboard', async () => {
    vi.stubGlobal('navigator', {});
    expect(canCopyText()).toBe(false);
    await expect(copyText('x')).rejects.toThrow(/no clipboard/);
  });
});

describe('shareContent', () => {
  it('maps message to text for the Web Share API', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share });
    expect(canShare()).toBe(true);
    await shareContent({ message: 'Get it', url: 'https://x/y' });
    expect(share).toHaveBeenCalledWith({ text: 'Get it', url: 'https://x/y' });
  });

  it('rejects where there is no share sheet', async () => {
    vi.stubGlobal('navigator', {});
    expect(canShare()).toBe(false);
    await expect(shareContent({ message: 'x' })).rejects.toThrow();
  });
});

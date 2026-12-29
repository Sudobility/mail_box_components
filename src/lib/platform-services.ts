/**
 * Platform services: opening a link, copying text, sharing.
 *
 * The same functions, with the same signatures, are exported by
 * `@sudobility/components-rn` (`src/lib/platform-services.ts`), so code shared
 * across web and React Native through `@sudobility/ui/components` can do these
 * things without a platform file (plan `ui.md`). Each returns a promise that
 * rejects when the platform cannot do it, or the user dismisses it; the
 * `can*` checks say up front whether to offer the action at all.
 */

export interface OpenUrlOptions {
  /** Save the file instead of showing it (web: `<a download>`). */
  download?: boolean;
  /** Replace the current page (web: `location.assign`) instead of a new tab. */
  sameWindow?: boolean;
}

export interface ShareContent {
  /** The text to share. Include the URL in it too: Android shares only text. */
  message: string;
  url?: string;
}

/** Opens a URL: a new tab, the current page, or a download on web. */
export async function openUrl(
  url: string,
  options: OpenUrlOptions = {}
): Promise<void> {
  if (options.download) {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = '';
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return;
  }
  if (options.sameWindow) {
    window.location.assign(url);
    return;
  }
  // With `noopener` browsers return null even on success, so a blocked popup
  // cannot be detected here.
  window.open(url, '_blank', 'noopener,noreferrer');
}

/** Whether `copyText` can work here (the async Clipboard API exists). */
export function canCopyText(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'
  );
}

/** Copies text to the clipboard. */
export async function copyText(text: string): Promise<void> {
  if (!canCopyText()) throw new Error('copyText: no clipboard');
  await navigator.clipboard.writeText(text);
}

/** Whether `shareContent` can work here (the Web Share API exists). */
export function canShare(): boolean {
  return (
    typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  );
}

/** Opens the system share sheet. Rejects when dismissed or unavailable. */
export async function shareContent(content: ShareContent): Promise<void> {
  if (!canShare()) throw new Error('shareContent: no share sheet');
  await navigator.share({ text: content.message, url: content.url });
}

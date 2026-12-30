/**
 * PasteArea: hears what is pasted into the fields inside it.
 *
 * The same component, with the same props, is exported by
 * `@sudobility/components-rn` (`src/ui/PasteArea`).
 *
 * - Web (this file): a `<div>` that takes the `paste` clipboard event of the
 *   focused field inside it (the event bubbles) and calls `onPaste` with the
 *   clipboard's plain text and, when there is one, its HTML. The paste still
 *   happens unless `preventDefault`, which leaves inserting to the caller.
 *   `disabled` stops the calls, not the pasting.
 * - React Native: renders the children in a `View` and never calls
 *   `onPaste`: React Native has no paste event. A field there sees pasted
 *   text only as a change of its value.
 */
import type { ClipboardEvent, ReactNode } from 'react';

export interface PasteAreaProps {
  children?: ReactNode;
  /** Called with what was pasted (web only). */
  onPaste: (content: { text: string; html?: string }) => void;
  /** Stop the browser inserting the pasted content. Default false. */
  preventDefault?: boolean;
  disabled?: boolean;
  className?: string;
}

export function PasteArea({
  children,
  onPaste,
  preventDefault = false,
  disabled = false,
  className,
}: PasteAreaProps): ReactNode {
  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const data = event.clipboardData;
    if (!data) return;
    if (preventDefault) event.preventDefault();
    const html = data.getData('text/html');
    onPaste({
      text: data.getData('text/plain'),
      ...(html ? { html } : {}),
    });
  };
  return (
    <div className={className} onPaste={handlePaste}>
      {children}
    </div>
  );
}
PasteArea.displayName = 'PasteArea';

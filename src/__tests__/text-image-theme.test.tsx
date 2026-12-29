/**
 * Text and Image draw only semantic theme classes, with no theme configured
 * too: the design system's un-themed fallback (gray palette, `dark:` grays)
 * must not leak through, or pages cannot follow the app theme.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Text } from '../ui/text';
import { Image } from '../media/image';

const PALETTE =
  /(?:^|\s)(?:\S+:)?(?:text|bg|border)-(?:gray|slate|zinc|neutral|stone)-\d{2,3}(?=\s|$)/;

describe('Text colours', () => {
  it('default is text-foreground, with no palette or dark: gray', () => {
    render(<Text>Body</Text>);
    const cls = screen.getByText('Body').className;
    expect(cls).toContain('text-foreground');
    expect(cls).not.toMatch(PALETTE);
  });

  it('muted is text-muted-foreground, with no palette or dark: gray', () => {
    for (const size of ['xs', 'sm', 'base', 'lg', 'xl'] as const) {
      const { unmount } = render(
        <Text color='muted' size={size}>
          Muted
        </Text>
      );
      const cls = screen.getByText('Muted').className;
      expect(cls).toContain('text-muted-foreground');
      expect(cls).not.toContain('text-foreground ');
      expect(cls).not.toMatch(PALETTE);
      unmount();
    }
  });

  it('keeps the rest of the design variant (font, size)', () => {
    render(<Text size='xs'>Small</Text>);
    const cls = screen.getByText('Small').className;
    expect(cls).toContain('font-sans');
    expect(cls).toContain('text-xs');
  });
});

describe('Image classes', () => {
  it('uses bg-muted and border-border, no palette classes', () => {
    const { container } = render(<Image src='/a.png' alt='a' border />);
    const box = container.firstElementChild as HTMLElement;
    expect(box.className).toContain('bg-muted');
    expect(box.className).toContain('border-border');
    expect(box.className).not.toMatch(PALETTE);
  });
});

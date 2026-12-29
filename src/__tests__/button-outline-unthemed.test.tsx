/**
 * With no theme configured (this file never calls `configureTheme`), the
 * outline Button still draws semantic classes: `@sudobility/design`'s outline
 * variant has no palette fallback, so pages follow the app theme.
 */
import { render, screen } from '@testing-library/react';
import { getActiveTheme } from '@sudobility/design';
import { Button } from '../ui/button';

const PALETTE =
  /^(?:[a-z-]+:)*(?:bg|text|border|ring|ring-offset)-(?:white|black|(?:gray|slate|zinc|neutral|stone|blue)-\d{2,3})$/;

describe('outline Button without a theme', () => {
  it('uses semantic tokens at every size', () => {
    expect(getActiveTheme()).toBeNull();
    for (const size of [undefined, 'sm', 'lg'] as const) {
      const { unmount } = render(
        <Button variant='outline' size={size}>
          b
        </Button>
      );
      const classes = screen.getByRole('button').className.split(/\s+/);
      unmount();
      expect(classes).toContain('text-foreground');
      expect(classes).toContain('border-input');
      expect(classes).toContain('focus-visible:ring-ring');
      expect(classes.filter(c => PALETTE.test(c))).toEqual([]);
    }
  });
});

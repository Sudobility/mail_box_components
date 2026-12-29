import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ContentLayout, type ContentContainerStyle } from '../layout';

describe('ContentLayout', () => {
  it('applies contentContainerStyle as the content region style', () => {
    const style: ContentContainerStyle = { paddingBottom: 34 };
    render(
      <ContentLayout
        header={<span>Header</span>}
        contentClassName='p-4'
        contentContainerStyle={style}
      >
        <span>Body</span>
      </ContentLayout>
    );
    const content = screen.getByText('Body').parentElement as HTMLElement;
    expect(content.className).toContain('p-4');
    expect(content.style.paddingBottom).toBe('34px');
  });

  it('accepts onRefresh/refreshing and ignores them on the web', () => {
    const onRefresh = vi.fn();
    const { container } = render(
      <ContentLayout header={null} onRefresh={onRefresh} refreshing>
        <span>Body</span>
      </ContentLayout>
    );
    expect(screen.getByText('Body')).toBeTruthy();
    expect(onRefresh).not.toHaveBeenCalled();
    // No refresh control or extra attribute reaches the DOM.
    expect(container.querySelector('[refreshing]')).toBeNull();
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('renders no style on the content region without contentContainerStyle', () => {
    render(
      <ContentLayout header={null}>
        <span>Body</span>
      </ContentLayout>
    );
    const content = screen.getByText('Body').parentElement as HTMLElement;
    expect(content.getAttribute('style')).toBeNull();
  });
});

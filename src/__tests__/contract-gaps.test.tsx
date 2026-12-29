import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Column, Grid, Pressable, Row, Spinner, Table, Text } from '../index';

describe('Pressable link mode', () => {
  it('renders an <a href> with the same press handling', () => {
    const onClick = vi.fn();
    render(
      <Pressable href='/docs' target='_blank' onClick={onClick} label='Docs'>
        <span>Docs</span>
      </Pressable>
    );
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link.getAttribute('href')).toBe('/docs');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.className).toMatch(/flex-col/);
    fireEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('lets onClick cancel the navigation with preventDefault', () => {
    render(
      <Pressable href='/x' onClick={e => e.preventDefault()}>
        <span>Go</span>
      </Pressable>
    );
    const link = screen.getByRole('link', { name: 'Go' });
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('has no href and is aria-disabled when disabled', () => {
    const onClick = vi.fn();
    render(
      <Pressable href='/x' disabled onClick={onClick} testID='l'>
        <span>Go</span>
      </Pressable>
    );
    const link = screen.getByTestId('l');
    expect(link.hasAttribute('href')).toBe(false);
    expect(link.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('takes role and aria-label', () => {
    render(
      <Pressable role='tab' aria-label='First'>
        <span>1</span>
      </Pressable>
    );
    expect(screen.getByRole('tab', { name: 'First' })).toBeTruthy();
  });
});

describe('Text', () => {
  it('truncates one line with numberOfLines={1}', () => {
    render(<Text numberOfLines={1}>long</Text>);
    const el = screen.getByText('long');
    expect(el.style.whiteSpace).toBe('nowrap');
    expect(el.style.textOverflow).toBe('ellipsis');
    expect(el.style.overflow).toBe('hidden');
  });

  it('clamps several lines with numberOfLines', () => {
    render(<Text numberOfLines={3}>long</Text>);
    const el = screen.getByText('long');
    expect(el.style.getPropertyValue('-webkit-line-clamp')).toBe('3');
    expect(el.style.overflow).toBe('hidden');
  });

  it('maps selectable to user-select', () => {
    render(
      <>
        <Text selectable={false}>a</Text>
        <Text selectable>b</Text>
        <Text>c</Text>
      </>
    );
    expect(screen.getByText('a').style.userSelect).toBe('none');
    expect(screen.getByText('b').style.userSelect).toBe('text');
    expect(screen.getByText('c').getAttribute('style')).toBeNull();
  });

  it('takes role and aria-live', () => {
    render(
      <Text role='status' aria-live='polite'>
        Saved
      </Text>
    );
    const el = screen.getByRole('status');
    expect(el.textContent).toBe('Saved');
    expect(el.getAttribute('aria-live')).toBe('polite');
  });
});

describe('Spinner', () => {
  it('is labelled with ariaLabel and uses semantic colours', () => {
    render(<Spinner ariaLabel='Fetching' variant='white' />);
    const el = screen.getByRole('status', { name: 'Fetching' });
    expect(el.className).toMatch(/border-t-primary-foreground/);
    expect(el.className).not.toMatch(/white/);
  });
});

describe('Grid', () => {
  it('takes a number or a per-breakpoint object', () => {
    const { container, rerender } = render(
      <Grid cols={3}>
        <span>a</span>
      </Grid>
    );
    expect((container.firstChild as HTMLElement).className).toMatch(
      /grid-cols-3/
    );
    rerender(
      <Grid cols={{ sm: 1, md: 2 }}>
        <span>a</span>
      </Grid>
    );
    expect((container.firstChild as HTMLElement).className).toMatch(
      /md:grid-cols-2/
    );
  });
});

describe('Table', () => {
  it('names the table with aria-label', () => {
    render(
      <Table
        aria-label='Users'
        columns={[{ key: 'name', label: 'Name' }]}
        data={[{ name: 'Ann' }]}
        keyExtractor={r => r.name}
      />
    );
    expect(screen.getByRole('table', { name: 'Users' })).toBeTruthy();
  });
});

describe('Row and Column children', () => {
  it('accept no children and conditional ones', () => {
    const show = false as boolean;
    const { container } = render(
      <>
        <Row />
        <Column>{null}</Column>
        <Column>{show && <span>x</span>}</Column>
        <Row>{undefined}</Row>
      </>
    );
    expect(container.querySelectorAll('div')).toHaveLength(4);
  });
});

describe('Text aria-label', () => {
  it('names a status by its label instead of the visible text', () => {
    render(
      <Text role='status' aria-label='Loading balance'>
        ...
      </Text>
    );
    expect(screen.getByRole('status')).toHaveAttribute(
      'aria-label',
      'Loading balance'
    );
  });
});

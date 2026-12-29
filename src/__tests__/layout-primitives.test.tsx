import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Column, Pressable, Row } from '../index';

describe('Row and Column', () => {
  it('lay out in the direction they name', () => {
    render(
      <>
        <Row className='r'>
          <span>a</span>
        </Row>
        <Column className='c'>
          <span>b</span>
        </Column>
      </>
    );
    const row = screen.getByText('a').parentElement as HTMLElement;
    const column = screen.getByText('b').parentElement as HTMLElement;
    expect(row.className).toMatch(/flex-row/);
    expect(column.className).toMatch(/flex-col/);
    expect(row.className).toMatch(/\br\b/);
  });
});

describe('Pressable', () => {
  it('is a button that calls onClick', () => {
    const onClick = vi.fn();
    render(
      <Pressable label='Open' onClick={onClick} testID='tile'>
        <span>Tile</span>
      </Pressable>
    );
    const button = screen.getByRole('button', { name: 'Open' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('data-testid')).toBe('tile');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick when disabled', () => {
    const onClick = vi.fn();
    render(
      <Pressable disabled onClick={onClick}>
        Tile
      </Pressable>
    );
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Button with href', () => {
  it('renders a link that keeps the button look and onClick', async () => {
    const { Button } = await import('../index');
    const onClick = vi.fn(e => e.preventDefault());
    render(
      <Button
        href='https://x/plugin.zip'
        download
        variant='primary'
        onClick={onClick}
      >
        Download
      </Button>
    );
    const link = screen.getByRole('link', { name: 'Download' });
    expect(link.getAttribute('href')).toBe('https://x/plugin.zip');
    expect(link.hasAttribute('download')).toBe(true);
    fireEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('drops the href when disabled', async () => {
    const { Button } = await import('../index');
    render(
      <Button href='https://x' disabled>
        Go
      </Button>
    );
    const link = screen.getByText('Go');
    expect(link.getAttribute('href')).toBeNull();
    expect(link.getAttribute('aria-disabled')).toBe('true');
  });
});

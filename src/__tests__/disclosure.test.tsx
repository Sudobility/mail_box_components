/* global HTMLDetailsElement -- a DOM type the lint globals do not list */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Disclosure } from '../ui/disclosure';

describe('Disclosure', () => {
  it('is a details element with a summary, closed by default', () => {
    render(
      <Disclosure summary='More' testID='d'>
        <p>Body</p>
      </Disclosure>
    );
    const details = screen.getByTestId('d') as HTMLDetailsElement;
    expect(details.tagName).toBe('DETAILS');
    expect(details.open).toBe(false);
    expect(screen.getByText('More').tagName).toBe('SUMMARY');
    expect(details.contains(screen.getByText('Body'))).toBe(true);
  });

  it('opens and closes on a summary click when uncontrolled', () => {
    const onOpenChange = vi.fn();
    render(
      <Disclosure summary='More' testID='d' onOpenChange={onOpenChange}>
        <p>Body</p>
      </Disclosure>
    );
    const details = screen.getByTestId('d') as HTMLDetailsElement;
    fireEvent.click(screen.getByText('More'));
    expect(details.open).toBe(true);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByText('More'));
    expect(details.open).toBe(false);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('honours defaultOpen', () => {
    render(
      <Disclosure summary='More' testID='d' defaultOpen>
        <p>Body</p>
      </Disclosure>
    );
    expect((screen.getByTestId('d') as HTMLDetailsElement).open).toBe(true);
  });

  it('follows `open` when controlled', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Disclosure
        summary='More'
        testID='d'
        open={false}
        onOpenChange={onOpenChange}
      >
        <p>Body</p>
      </Disclosure>
    );
    const details = screen.getByTestId('d') as HTMLDetailsElement;
    fireEvent.click(screen.getByText('More'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    // The owner has not followed yet.
    expect(details.open).toBe(false);
    rerender(
      <Disclosure summary='More' testID='d' open onOpenChange={onOpenChange}>
        <p>Body</p>
      </Disclosure>
    );
    expect(details.open).toBe(true);
  });

  it('reports a toggle the browser made itself', () => {
    const onOpenChange = vi.fn();
    render(
      <Disclosure summary='More' testID='d' onOpenChange={onOpenChange}>
        <p>Body</p>
      </Disclosure>
    );
    const details = screen.getByTestId('d') as HTMLDetailsElement;
    details.open = true;
    fireEvent(details, new Event('toggle'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(details.open).toBe(true);
  });

  it('ignores presses when disabled', () => {
    const onOpenChange = vi.fn();
    render(
      <Disclosure
        summary='More'
        testID='d'
        disabled
        onOpenChange={onOpenChange}
      >
        <p>Body</p>
      </Disclosure>
    );
    fireEvent.click(screen.getByText('More'));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect((screen.getByTestId('d') as HTMLDetailsElement).open).toBe(false);
    expect(screen.getByText('More').getAttribute('aria-disabled')).toBe('true');
  });

  it('passes the class names on', () => {
    render(
      <Disclosure
        summary='More'
        testID='d'
        className='outer'
        summaryClassName='head'
        contentClassName='body'
      >
        <p>Body</p>
      </Disclosure>
    );
    expect(screen.getByTestId('d').className).toContain('outer');
    expect(screen.getByText('More').className).toContain('head');
    expect(screen.getByText('Body').parentElement?.className).toBe('body');
  });
});

describe('Disclosure (third round)', () => {
  it('puts a test id on the summary, which toggles', () => {
    const onOpenChange = vi.fn();
    render(
      <Disclosure
        summary='More'
        testID='d'
        summaryTestID='d-summary'
        onOpenChange={onOpenChange}
      >
        <p>Body</p>
      </Disclosure>
    );
    const summary = screen.getByTestId('d-summary');
    expect(summary.tagName).toBe('SUMMARY');
    expect(summary).not.toHaveClass('list-none');
    fireEvent.click(summary);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect((screen.getByTestId('d') as HTMLDetailsElement).open).toBe(true);
  });

  it('hides the browser’s marker when told to', () => {
    render(
      <Disclosure summary='More' summaryTestID='s' marker={false}>
        <p>Body</p>
      </Disclosure>
    );
    expect(screen.getByTestId('s')).toHaveClass('list-none');
    expect(screen.getByTestId('s').className).toContain(
      '[&::-webkit-details-marker]:hidden'
    );
  });
});

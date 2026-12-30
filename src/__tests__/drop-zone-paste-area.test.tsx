import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DropZone } from '../ui/drop-zone';
import { PasteArea } from '../ui/paste-area';

const transfer = (files: File[]) => ({ types: ['Files'], files });
const txt = new File(['hi'], 'a.txt', { type: 'text/plain' });
const png = new File(['x'], 'b.png', { type: 'image/png' });

describe('DropZone', () => {
  it('marks itself active while files are dragged over it', () => {
    const { getByTestId } = render(
      <DropZone
        onFiles={() => {}}
        className='zone'
        activeClassName='zone-active'
        testID='zone'
      >
        <span data-testid='child'>drop here</span>
      </DropZone>
    );
    const zone = getByTestId('zone');
    expect(zone.className).toBe('zone');
    expect(zone.hasAttribute('data-active')).toBe(false);

    fireEvent.dragEnter(zone, { dataTransfer: transfer([]) });
    expect(zone.getAttribute('data-active')).toBe('true');
    expect(zone.className).toBe('zone zone-active');

    // Crossing a child enters again before leaving once: still active.
    fireEvent.dragEnter(getByTestId('child'), { dataTransfer: transfer([]) });
    fireEvent.dragLeave(getByTestId('child'), { dataTransfer: transfer([]) });
    expect(zone.getAttribute('data-active')).toBe('true');

    fireEvent.dragLeave(zone, { dataTransfer: transfer([]) });
    expect(zone.hasAttribute('data-active')).toBe(false);
    expect(zone.className).toBe('zone');
  });

  it('allows the drop and hands over the files', async () => {
    const onFiles = vi.fn();
    const { getByTestId } = render(
      <DropZone onFiles={onFiles} testID='zone' />
    );
    const zone = getByTestId('zone');
    expect(fireEvent.dragOver(zone, { dataTransfer: transfer([]) })).toBe(
      false
    );
    fireEvent.dragEnter(zone, { dataTransfer: transfer([]) });
    expect(fireEvent.drop(zone, { dataTransfer: transfer([txt, png]) })).toBe(
      false
    );
    expect(zone.hasAttribute('data-active')).toBe(false);
    expect(onFiles).toHaveBeenCalledTimes(1);
    const files = onFiles.mock.calls[0][0];
    expect(files.map((f: { name: string }) => f.name)).toEqual([
      'a.txt',
      'b.png',
    ]);
    expect(files[0]).toMatchObject({ mime: 'text/plain', size: 2 });
    expect(await files[0].text()).toBe('hi');
  });

  it('keeps only the files that pass accept', () => {
    const onFiles = vi.fn();
    const { getByTestId } = render(
      <DropZone onFiles={onFiles} accept='image/*' testID='zone' />
    );
    fireEvent.drop(getByTestId('zone'), {
      dataTransfer: transfer([txt, png]),
    });
    expect(onFiles.mock.calls[0][0]).toHaveLength(1);
    expect(onFiles.mock.calls[0][0][0].name).toBe('b.png');
    fireEvent.drop(getByTestId('zone'), { dataTransfer: transfer([txt]) });
    expect(onFiles).toHaveBeenCalledTimes(1);
  });

  it('ignores drags that carry no files, and everything when disabled', () => {
    const onFiles = vi.fn();
    const { getByTestId, rerender } = render(
      <DropZone onFiles={onFiles} testID='zone' />
    );
    const zone = getByTestId('zone');
    const text = { types: ['text/plain'], files: [] };
    fireEvent.dragEnter(zone, { dataTransfer: text });
    expect(zone.hasAttribute('data-active')).toBe(false);
    expect(fireEvent.dragOver(zone, { dataTransfer: text })).toBe(true);

    rerender(<DropZone onFiles={onFiles} disabled testID='zone' />);
    fireEvent.dragEnter(zone, { dataTransfer: transfer([]) });
    expect(zone.hasAttribute('data-active')).toBe(false);
    expect(fireEvent.drop(zone, { dataTransfer: transfer([txt]) })).toBe(true);
    expect(onFiles).not.toHaveBeenCalled();
  });
});

describe('PasteArea', () => {
  const clipboard = (data: Record<string, string>) => ({
    clipboardData: { getData: (type: string) => data[type] ?? '' },
  });

  it('reports the text and HTML pasted into a field inside it', () => {
    const onPaste = vi.fn();
    const { getByTestId } = render(
      <PasteArea onPaste={onPaste} className='area'>
        <input data-testid='field' />
      </PasteArea>
    );
    expect(getByTestId('field').parentElement?.className).toBe('area');
    const delivered = fireEvent.paste(
      getByTestId('field'),
      clipboard({ 'text/plain': 'hello', 'text/html': '<b>hello</b>' })
    );
    expect(delivered).toBe(true);
    expect(onPaste).toHaveBeenCalledWith({
      text: 'hello',
      html: '<b>hello</b>',
    });
    fireEvent.paste(getByTestId('field'), clipboard({ 'text/plain': 'plain' }));
    expect(onPaste).toHaveBeenLastCalledWith({ text: 'plain' });
  });

  it('prevents the insertion when asked', () => {
    const onPaste = vi.fn();
    const { getByTestId } = render(
      <PasteArea onPaste={onPaste} preventDefault>
        <input data-testid='field' />
      </PasteArea>
    );
    expect(
      fireEvent.paste(getByTestId('field'), clipboard({ 'text/plain': 'x' }))
    ).toBe(false);
    expect(onPaste).toHaveBeenCalledTimes(1);
  });

  it('stays silent when disabled', () => {
    const onPaste = vi.fn();
    const { getByTestId } = render(
      <PasteArea onPaste={onPaste} disabled preventDefault>
        <input data-testid='field' />
      </PasteArea>
    );
    expect(
      fireEvent.paste(getByTestId('field'), clipboard({ 'text/plain': 'x' }))
    ).toBe(true);
    expect(onPaste).not.toHaveBeenCalled();
  });
});

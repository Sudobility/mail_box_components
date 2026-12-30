import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { DragSurface } from '../ui/drag-surface';
import { Box } from '../ui/box';
import type { ElementHandle } from '../lib/element-props';

const setup = (
  props: Partial<React.ComponentProps<typeof DragSurface>> = {}
) => {
  const handlers = {
    onDragStart: vi.fn(),
    onDragMove: vi.fn(),
    onDragEnd: vi.fn(),
  };
  render(
    <DragSurface testID='surface' {...handlers} {...props}>
      <span>content</span>
    </DragSurface>
  );
  const surface = screen.getByTestId('surface');
  surface.getBoundingClientRect = () =>
    ({
      left: 10,
      top: 20,
      right: 110,
      bottom: 120,
      width: 100,
      height: 100,
      x: 10,
      y: 20,
    }) as DOMRect;
  return { surface, ...handlers };
};

describe('DragSurface', () => {
  it('renders its children on a surface that does not scroll under touch', () => {
    const { surface } = setup({ className: 'h-40' });
    expect(screen.getByText('content')).toBeTruthy();
    expect(surface.style.touchAction).toBe('none');
    expect(surface.className).toContain('h-40');
  });

  it('reports start, move and end relative to the surface and the start', () => {
    const { surface, onDragStart, onDragMove, onDragEnd } = setup();
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 30, clientY: 50 });
    expect(onDragStart).toHaveBeenCalledWith({
      x: 20,
      y: 30,
      dx: 0,
      dy: 0,
      clientX: 30,
      clientY: 50,
    });
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 45, clientY: 40 });
    expect(onDragMove).toHaveBeenCalledWith({
      x: 35,
      y: 20,
      dx: 15,
      dy: -10,
      clientX: 45,
      clientY: 40,
    });
    fireEvent.pointerUp(surface, { pointerId: 1, clientX: 60, clientY: 70 });
    expect(onDragEnd).toHaveBeenCalledWith({
      x: 50,
      y: 50,
      dx: 30,
      dy: 20,
      clientX: 60,
      clientY: 70,
    });
    // The drag is over: further moves report nothing.
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 70, clientY: 70 });
    expect(onDragMove).toHaveBeenCalledTimes(1);
  });

  it('captures the pointer for the drag', () => {
    const { surface } = setup();
    const capture = vi.fn();
    (surface as HTMLElement).setPointerCapture = capture;
    fireEvent.pointerDown(surface, { pointerId: 7, clientX: 30, clientY: 50 });
    expect(capture).toHaveBeenCalledWith(7);
  });

  it('ends the drag when it is cancelled', () => {
    const { surface, onDragEnd } = setup();
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 30, clientY: 50 });
    fireEvent.pointerCancel(surface, {
      pointerId: 1,
      clientX: 32,
      clientY: 50,
    });
    expect(onDragEnd).toHaveBeenCalledWith({
      x: 22,
      y: 30,
      dx: 2,
      dy: 0,
      clientX: 32,
      clientY: 50,
    });
  });

  it('ignores moves without a drag and other pointers during one', () => {
    const { surface, onDragStart, onDragMove } = setup();
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 45, clientY: 40 });
    expect(onDragMove).not.toHaveBeenCalled();
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 30, clientY: 50 });
    fireEvent.pointerDown(surface, { pointerId: 2, clientX: 31, clientY: 51 });
    fireEvent.pointerMove(surface, { pointerId: 2, clientX: 45, clientY: 40 });
    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(onDragMove).not.toHaveBeenCalled();
  });

  it('starts no drag when disabled', () => {
    const { surface, onDragStart, onDragMove } = setup({ disabled: true });
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 30, clientY: 50 });
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 45, clientY: 40 });
    expect(onDragStart).not.toHaveBeenCalled();
    expect(onDragMove).not.toHaveBeenCalled();
  });
});

describe('DragSurface (third round)', () => {
  it('measures from another element with relativeTo', () => {
    const board = createRef<ElementHandle>();
    const onDragStart = vi.fn();
    const onDragMove = vi.fn();
    render(
      <Box handle={board} testID='board'>
        <DragSurface
          testID='port'
          relativeTo={board}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
        />
      </Box>
    );
    // The board, scrolled 300 down inside its scroller.
    screen.getByTestId('board').getBoundingClientRect = () =>
      ({ left: 40, top: -300 }) as DOMRect;
    const port = screen.getByTestId('port');
    port.getBoundingClientRect = () => ({ left: 500, top: 500 }) as DOMRect;
    fireEvent.pointerDown(port, { pointerId: 1, clientX: 140, clientY: 100 });
    expect(onDragStart).toHaveBeenCalledWith({
      x: 100,
      y: 400,
      dx: 0,
      dy: 0,
      clientX: 140,
      clientY: 100,
    });
    fireEvent.pointerMove(port, { pointerId: 1, clientX: 150, clientY: 90 });
    expect(onDragMove).toHaveBeenCalledWith(
      expect.objectContaining({ x: 110, y: 390, dx: 10, dy: -10 })
    );
  });

  it('falls back to its own box while relativeTo is empty', () => {
    const { surface, onDragStart } = setup({
      relativeTo: createRef<ElementHandle>(),
    });
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 30, clientY: 50 });
    expect(onDragStart).toHaveBeenCalledWith(
      expect.objectContaining({ x: 20, y: 30 })
    );
  });

  it('calls onDragCancel in place of onDragEnd for a cancelled drag', () => {
    const onDragCancel = vi.fn();
    const { surface, onDragEnd } = setup({ onDragCancel });
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 30, clientY: 50 });
    fireEvent.pointerCancel(surface, {
      pointerId: 1,
      clientX: 32,
      clientY: 50,
    });
    expect(onDragCancel).toHaveBeenCalledWith(
      expect.objectContaining({ x: 22, y: 30, dx: 2, dy: 0 })
    );
    expect(onDragEnd).not.toHaveBeenCalled();
    // A released drag still ends.
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 30, clientY: 50 });
    fireEvent.pointerUp(surface, { pointerId: 1, clientX: 31, clientY: 50 });
    expect(onDragEnd).toHaveBeenCalledTimes(1);
    expect(onDragCancel).toHaveBeenCalledTimes(1);
  });

  it('cancels the drag on Escape, with the last point', () => {
    const onDragCancel = vi.fn();
    const { surface, onDragMove, onDragEnd } = setup({ onDragCancel });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onDragCancel).not.toHaveBeenCalled();
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 30, clientY: 50 });
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 45, clientY: 40 });
    fireEvent.keyDown(document, { key: 'a' });
    expect(onDragCancel).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onDragCancel).toHaveBeenCalledWith(
      expect.objectContaining({ x: 35, y: 20, dx: 15, dy: -10 })
    );
    // The drag is over: no move, no end.
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 50, clientY: 40 });
    fireEvent.pointerUp(surface, { pointerId: 1, clientX: 50, clientY: 40 });
    expect(onDragMove).toHaveBeenCalledTimes(1);
    expect(onDragEnd).not.toHaveBeenCalled();
  });

  it('ends an Escaped drag through onDragEnd without onDragCancel', () => {
    const { surface, onDragEnd } = setup();
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 30, clientY: 50 });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onDragEnd).toHaveBeenCalledWith(
      expect.objectContaining({ x: 20, y: 30 })
    );
  });

  const nested = (stopPropagation: boolean) => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <DragSurface testID='node' onDragStart={outer}>
        <DragSurface
          testID='port'
          onDragStart={inner}
          stopPropagation={stopPropagation}
        />
      </DragSurface>
    );
    fireEvent.pointerDown(screen.getByTestId('port'), {
      pointerId: 1,
      clientX: 1,
      clientY: 1,
    });
    return { outer, inner };
  };

  it('keeps a drag from starting on the surface around it', () => {
    const { outer, inner } = nested(true);
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it('starts both without stopPropagation', () => {
    const { outer, inner } = nested(false);
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).toHaveBeenCalledTimes(1);
  });

  it('takes an element, a tooltip, a name, data and a dynamic style', () => {
    const { surface } = setup({
      as: 'span',
      title: 'Link',
      'aria-label': 'Out port',
      data: { node: 'n1', on: false },
      dynamicStyle: { left: 12, top: 34, width: 180, minHeight: 60 },
    });
    expect(surface.tagName).toBe('SPAN');
    expect(surface).toHaveAttribute('title', 'Link');
    expect(surface).toHaveAttribute('aria-label', 'Out port');
    expect(surface).toHaveAttribute('data-node', 'n1');
    expect(surface).toHaveAttribute('data-on', 'false');
    expect(surface.style.left).toBe('12px');
    expect(surface.style.top).toBe('34px');
    expect(surface.style.width).toBe('180px');
    expect(surface.style.minHeight).toBe('60px');
    expect(surface.style.touchAction).toBe('none');
  });
});

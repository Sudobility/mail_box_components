import { describe, expect, it, vi } from 'vitest';
import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { ReorderItem, ReorderList } from '../ui/reorder-list';

const transfer = () => {
  const store: Record<string, string> = {};
  return {
    setData: vi.fn((type: string, value: string) => {
      store[type] = value;
    }),
    getData: (type: string) => store[type] ?? '',
    effectAllowed: 'none',
    dropEffect: 'none',
  };
};

const setup = (
  onReorder = vi.fn(),
  props: { disabled?: boolean; bDisabled?: boolean } = {}
) => {
  render(
    <ReorderList
      onReorder={onReorder}
      aria-label='Scenes'
      testID='list'
      disabled={props.disabled}
    >
      <ReorderItem id='a' testID='a' activeClassName='is-active'>
        A
      </ReorderItem>
      <ReorderItem
        id='b'
        testID='b'
        activeClassName='is-active'
        className='row'
        disabled={props.bDisabled}
      >
        B
      </ReorderItem>
      <ReorderItem id='c' testID='c'>
        C
      </ReorderItem>
    </ReorderList>
  );
  return onReorder;
};

describe('ReorderList', () => {
  it('is a labelled list of draggable items', () => {
    setup();
    expect(screen.getByRole('list', { name: 'Scenes' })).toBe(
      screen.getByTestId('list')
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByTestId('a').getAttribute('draggable')).toBe('true');
  });

  it('puts the id in the drag data and reorders on drop', () => {
    const onReorder = setup();
    const dataTransfer = transfer();
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', 'a');
    fireEvent.dragOver(screen.getByTestId('b'), { dataTransfer });
    expect(screen.getByTestId('b').getAttribute('data-active')).toBe('true');
    expect(screen.getByTestId('b').className).toBe('row is-active');
    expect(screen.getByTestId('a').hasAttribute('data-active')).toBe(false);
    fireEvent.drop(screen.getByTestId('b'), { dataTransfer });
    // jsdom lays nothing out: the pointer (0) is not above the middle (0).
    expect(onReorder).toHaveBeenCalledWith('a', 'b', {
      side: 'after',
      fromList: undefined,
      toList: undefined,
    });
    expect(screen.getByTestId('b').hasAttribute('data-active')).toBe(false);
  });

  it('moves the active mark with the drag and clears it on leave and end', () => {
    setup();
    const dataTransfer = transfer();
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    fireEvent.dragOver(screen.getByTestId('b'), { dataTransfer });
    fireEvent.dragOver(screen.getByTestId('c'), { dataTransfer });
    expect(screen.getByTestId('b').hasAttribute('data-active')).toBe(false);
    expect(screen.getByTestId('c').getAttribute('data-active')).toBe('true');
    fireEvent.dragLeave(screen.getByTestId('c'), { dataTransfer });
    expect(screen.getByTestId('c').hasAttribute('data-active')).toBe(false);
    fireEvent.dragOver(screen.getByTestId('c'), { dataTransfer });
    fireEvent.dragEnd(screen.getByTestId('a'), { dataTransfer });
    expect(screen.getByTestId('c').hasAttribute('data-active')).toBe(false);
  });

  it('ignores a drop on the dragged item and a drop from outside the list', () => {
    const onReorder = setup();
    const dataTransfer = transfer();
    fireEvent.drop(screen.getByTestId('b'), { dataTransfer });
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    fireEvent.dragOver(screen.getByTestId('a'), { dataTransfer });
    expect(screen.getByTestId('a').hasAttribute('data-active')).toBe(false);
    fireEvent.drop(screen.getByTestId('a'), { dataTransfer });
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('makes a disabled item neither draggable nor a target', () => {
    const onReorder = setup(vi.fn(), { bDisabled: true });
    const dataTransfer = transfer();
    expect(screen.getByTestId('b').getAttribute('draggable')).toBe('false');
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    fireEvent.dragOver(screen.getByTestId('b'), { dataTransfer });
    fireEvent.drop(screen.getByTestId('b'), { dataTransfer });
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('disables every item with the list', () => {
    setup(vi.fn(), { disabled: true });
    expect(screen.getByTestId('a').getAttribute('draggable')).toBe('false');
    expect(screen.getByTestId('c').getAttribute('draggable')).toBe('false');
  });

  it('calls onDoubleClick, and onContextMenu in place of the browser menu', () => {
    const onDoubleClick = vi.fn();
    const onContextMenu = vi.fn();
    render(
      <ReorderList onReorder={vi.fn()}>
        <ReorderItem
          id='a'
          testID='a'
          onDoubleClick={onDoubleClick}
          onContextMenu={onContextMenu}
        >
          A
        </ReorderItem>
      </ReorderList>
    );
    fireEvent.doubleClick(screen.getByTestId('a'));
    expect(onDoubleClick).toHaveBeenCalledWith();
    // fireEvent returns false when the default was prevented.
    expect(
      fireEvent.contextMenu(screen.getByTestId('a'), {
        clientX: 12,
        clientY: 34,
      })
    ).toBe(false);
    expect(onContextMenu).toHaveBeenCalledWith({ x: 12, y: 34 });
  });

  it('refuses an item outside a list', () => {
    const error = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    expect(() => render(<ReorderItem id='a'>A</ReorderItem>)).toThrow(
      /ReorderList/
    );
    error.mockRestore();
  });
});

const rectOf = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
  }) as DOMRect;

/**
 * A drag event at a point: jsdom's drag events take no coordinates from
 * their init, so they are put on the event itself.
 */
const dragAt = (
  type: 'dragOver' | 'drop',
  element: HTMLElement,
  dataTransfer: ReturnType<typeof transfer>,
  clientX: number,
  clientY: number
) => {
  const event = createEvent[type](element, { dataTransfer });
  Object.defineProperty(event, 'clientX', { value: clientX });
  Object.defineProperty(event, 'clientY', { value: clientY });
  return fireEvent(element, event);
};

describe('ReorderList (third round)', () => {
  it('renders a ul of li without list roles, with the owner’s data and style', () => {
    const onClick = vi.fn();
    render(
      <ReorderList
        onReorder={vi.fn()}
        as='ul'
        testID='list'
        columns={3}
        className='grid'
        data={{ kind: 'cards' }}
        dynamicStyle={{ maxWidth: 400 }}
        hideMoveButtons
        columnClassName='p-1.5'
      >
        <ReorderItem
          id='s1'
          testID='a'
          data={{ 'scene-id': 's1', active: true }}
          dynamicStyle={{ borderLeftColor: 'rgb(1, 2, 3)' }}
          onClick={onClick}
        >
          A
        </ReorderItem>
      </ReorderList>
    );
    const list = screen.getByTestId('list');
    expect(list.tagName).toBe('UL');
    expect(list).not.toHaveAttribute('role');
    expect(list).toHaveAttribute('data-kind', 'cards');
    expect(list.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
    expect(list.style.maxWidth).toBe('400px');
    expect(list.className).toBe('grid');
    const item = screen.getByTestId('a');
    expect(item.tagName).toBe('LI');
    expect(item).not.toHaveAttribute('role');
    expect(item).toHaveAttribute('data-scene-id', 's1');
    expect(item).toHaveAttribute('data-active', 'true');
    expect(item.style.borderLeftColor).toBe('rgb(1, 2, 3)');
    expect(list.querySelectorAll('li[data-scene-id]')).toHaveLength(1);
    fireEvent.click(item);
    expect(onClick).toHaveBeenCalledWith();
  });

  it('lets an item choose its own element', () => {
    render(
      <ReorderList onReorder={vi.fn()} as='ol'>
        <ReorderItem id='a' testID='a' as='div'>
          A
        </ReorderItem>
      </ReorderList>
    );
    expect(screen.getByTestId('a').tagName).toBe('DIV');
    expect(screen.getByTestId('a')).toHaveAttribute('role', 'listitem');
  });

  const sides = (axis: 'x' | 'y' | undefined) => {
    const onReorder = vi.fn();
    const onDragOver = vi.fn();
    render(
      <ReorderList onReorder={onReorder} axis={axis}>
        <ReorderItem id='a' testID='a' draggingClassName='is-dragging'>
          A
        </ReorderItem>
        <ReorderItem
          id='b'
          testID='b'
          beforeClassName='drop-before'
          afterClassName='drop-after'
          onDragOver={onDragOver}
        >
          B
        </ReorderItem>
      </ReorderList>
    );
    screen.getByTestId('b').getBoundingClientRect = () =>
      rectOf(100, 200, 80, 40);
    return { onReorder, onDragOver };
  };

  it('tells the top half of the target from the bottom half', () => {
    const { onReorder, onDragOver } = sides(undefined);
    const dataTransfer = transfer();
    const a = screen.getByTestId('a');
    const b = screen.getByTestId('b');
    fireEvent.dragStart(a, { dataTransfer });
    expect(a).toHaveAttribute('data-dragging', 'true');
    expect(a).toHaveClass('is-dragging');
    // Far right, but in the top half: the vertical axis decides.
    dragAt('dragOver', b, dataTransfer, 179, 203);
    expect(b).toHaveAttribute('data-drop', 'before');
    expect(b).toHaveClass('drop-before');
    expect(b).not.toHaveClass('drop-after');
    expect(onDragOver).toHaveBeenLastCalledWith('before');
    dragAt('dragOver', b, dataTransfer, 101, 230);
    expect(b).toHaveAttribute('data-drop', 'after');
    expect(b).toHaveClass('drop-after');
    expect(b).not.toHaveClass('drop-before');
    expect(onDragOver).toHaveBeenLastCalledWith('after');
    dragAt('drop', b, dataTransfer, 140, 203);
    expect(onReorder).toHaveBeenCalledWith('a', 'b', {
      side: 'before',
      fromList: undefined,
      toList: undefined,
    });
    expect(b).not.toHaveAttribute('data-drop');
    expect(a).not.toHaveAttribute('data-dragging');
    expect(a).not.toHaveClass('is-dragging');
  });

  it('tells the left half from the right half with axis x', () => {
    const { onReorder } = sides('x');
    const dataTransfer = transfer();
    const b = screen.getByTestId('b');
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    // Bottom edge, but in the left half.
    dragAt('dragOver', b, dataTransfer, 108, 239);
    expect(b).toHaveAttribute('data-drop', 'before');
    dragAt('drop', b, dataTransfer, 170, 201);
    expect(onReorder).toHaveBeenCalledWith(
      'a',
      'b',
      expect.objectContaining({ side: 'after' })
    );
  });

  it('keeps the owner’s data-active apart from the drag’s mark', () => {
    render(
      <ReorderList onReorder={vi.fn()}>
        <ReorderItem id='a' testID='a'>
          A
        </ReorderItem>
        <ReorderItem id='b' testID='b' data={{ active: undefined }}>
          B
        </ReorderItem>
      </ReorderList>
    );
    const dataTransfer = transfer();
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    fireEvent.dragOver(screen.getByTestId('b'), { dataTransfer });
    // The scene is not the active one: the drag does not say it is.
    expect(screen.getByTestId('b')).not.toHaveAttribute('data-active');
    expect(screen.getByTestId('b')).toHaveAttribute('data-drop');
    fireEvent.dragEnd(screen.getByTestId('a'), { dataTransfer });
  });

  const twoLists = (group: string | undefined) => {
    const first = vi.fn();
    const second = vi.fn();
    render(
      <>
        <ReorderList onReorder={first} group={group} listId='one'>
          <ReorderItem id='a' testID='a'>
            A
          </ReorderItem>
        </ReorderList>
        <ReorderList onReorder={second} group={group} listId='two'>
          <ReorderItem id='x' testID='x'>
            X
          </ReorderItem>
        </ReorderList>
      </>
    );
    return { first, second };
  };

  it('drops across lists of one group, telling the target list', () => {
    const { first, second } = twoLists('beats');
    const dataTransfer = transfer();
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    fireEvent.dragOver(screen.getByTestId('x'), { dataTransfer });
    expect(screen.getByTestId('x')).toHaveAttribute('data-active', 'true');
    fireEvent.drop(screen.getByTestId('x'), { dataTransfer });
    expect(second).toHaveBeenCalledWith('a', 'x', {
      side: 'after',
      fromList: 'one',
      toList: 'two',
    });
    expect(first).not.toHaveBeenCalled();
    expect(screen.getByTestId('x')).not.toHaveAttribute('data-active');
  });

  it('takes nothing from another list without a group', () => {
    const { first, second } = twoLists(undefined);
    const dataTransfer = transfer();
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    // An unprevented dragover is how the browser refuses the drop.
    expect(fireEvent.dragOver(screen.getByTestId('x'), { dataTransfer })).toBe(
      true
    );
    expect(screen.getByTestId('x')).not.toHaveAttribute('data-active');
    fireEvent.drop(screen.getByTestId('x'), { dataTransfer });
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
    fireEvent.dragEnd(screen.getByTestId('a'), { dataTransfer });
  });

  it('names its list in a drop inside one list', () => {
    const onReorder = vi.fn();
    render(
      <ReorderList onReorder={onReorder} listId='one'>
        <ReorderItem id='a' testID='a'>
          A
        </ReorderItem>
        <ReorderItem id='b' testID='b'>
          B
        </ReorderItem>
      </ReorderList>
    );
    const dataTransfer = transfer();
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    fireEvent.dragOver(screen.getByTestId('b'), { dataTransfer });
    fireEvent.drop(screen.getByTestId('b'), { dataTransfer });
    expect(onReorder).toHaveBeenCalledWith('a', 'b', {
      side: 'after',
      fromList: 'one',
      toList: 'one',
    });
  });

  it('has items that cannot be picked up and items that take no drop', () => {
    const onReorder = vi.fn();
    const onDragStart = vi.fn();
    const onDragOver = vi.fn();
    render(
      <ReorderList onReorder={onReorder}>
        <ReorderItem
          id='a'
          testID='a'
          draggable={false}
          onDragStart={onDragStart}
        >
          A
        </ReorderItem>
        <ReorderItem id='b' testID='b'>
          B
        </ReorderItem>
        <ReorderItem id='c' testID='c' accepts={false} onDragOver={onDragOver}>
          C
        </ReorderItem>
      </ReorderList>
    );
    const dataTransfer = transfer();
    expect(screen.getByTestId('a').getAttribute('draggable')).toBe('false');
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    expect(onDragStart).not.toHaveBeenCalled();
    expect(dataTransfer.setData).not.toHaveBeenCalled();
    // Still a target.
    fireEvent.dragStart(screen.getByTestId('b'), { dataTransfer });
    fireEvent.dragOver(screen.getByTestId('c'), { dataTransfer });
    expect(onDragOver).not.toHaveBeenCalled();
    expect(screen.getByTestId('c')).not.toHaveAttribute('data-active');
    fireEvent.drop(screen.getByTestId('c'), { dataTransfer });
    expect(onReorder).not.toHaveBeenCalled();
    fireEvent.dragOver(screen.getByTestId('a'), { dataTransfer });
    fireEvent.drop(screen.getByTestId('a'), { dataTransfer });
    expect(onReorder).toHaveBeenCalledWith(
      'b',
      'a',
      expect.objectContaining({ side: 'after' })
    );
  });

  it('tells an item its drag started and ended', () => {
    const onDragStart = vi.fn();
    const onDragEnd = vi.fn();
    render(
      <ReorderList onReorder={vi.fn()}>
        <ReorderItem
          id='a'
          testID='a'
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        >
          A
        </ReorderItem>
      </ReorderList>
    );
    const dataTransfer = transfer();
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    expect(onDragStart).toHaveBeenCalledWith();
    expect(dataTransfer.effectAllowed).toBe('move');
    fireEvent.dragEnd(screen.getByTestId('a'), { dataTransfer });
    expect(onDragEnd).toHaveBeenCalledWith();
    expect(screen.getByTestId('a')).not.toHaveAttribute('data-dragging');
  });

  it('picks up the inner item of a list inside an item', () => {
    const outer = vi.fn();
    render(
      <ReorderList onReorder={vi.fn()}>
        <ReorderItem id='group' testID='group' onDragStart={outer}>
          <ReorderList onReorder={vi.fn()}>
            <ReorderItem id='inner' testID='inner'>
              I
            </ReorderItem>
          </ReorderList>
        </ReorderItem>
      </ReorderList>
    );
    const dataTransfer = transfer();
    fireEvent.dragStart(screen.getByTestId('inner'), { dataTransfer });
    expect(outer).not.toHaveBeenCalled();
    expect(dataTransfer.setData).toHaveBeenCalledTimes(1);
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', 'inner');
    fireEvent.dragEnd(screen.getByTestId('inner'), { dataTransfer });
  });

  it('scrolls an item into view when reveal turns true', () => {
    const scrollIntoView = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      const Row = ({ reveal }: { reveal: boolean }) => (
        <ReorderList onReorder={vi.fn()}>
          <ReorderItem id='a' reveal={reveal}>
            A
          </ReorderItem>
        </ReorderList>
      );
      const { rerender } = render(<Row reveal={false} />);
      expect(scrollIntoView).not.toHaveBeenCalled();
      rerender(<Row reveal />);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
      rerender(<Row reveal />);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });
});

/**
 * The fourth round: the rough edges the product libraries reported, and the
 * flow map's minimap / double-click zoom / pinch on `GraphSurface`.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { ActionMenu } from '../ui/action-menu';
import type { ActionMenuCloseReason } from '../ui/action-menu';
import { Spinner } from '../ui/spinner';
import { ScrollArea } from '../ui/scroll-area';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { Button } from '../ui/button';
import { ReorderItem, ReorderList } from '../ui/reorder-list';
import { CodeBlock } from '../core/CodeBlock';
import { GraphSurface } from '../ui/graph-surface';
import type {
  GraphNode,
  GraphSurfaceHandle,
  GraphView,
} from '../ui/graph-surface';
import { graphMinimapLayout } from '../lib/graph-surface.shared';
import * as components from '../index';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback?: string) => fallback ?? _key,
  }),
}));

describe('ActionMenu (round 4)', () => {
  const setup = (
    props: Partial<React.ComponentProps<typeof ActionMenu>> = {}
  ) => {
    const calls: string[] = [];
    const onClose = vi.fn((reason: ActionMenuCloseReason) => {
      calls.push(`close:${reason}`);
    });
    render(
      <div>
        <button data-testid='elsewhere' onClick={() => calls.push('elsewhere')}>
          Elsewhere
        </button>
        <ActionMenu
          open
          onClose={onClose}
          anchor={{ x: 10, y: 20 }}
          testID='menu'
          items={[
            { label: 'Edit', onClick: () => calls.push('edit') },
            { label: 'Delete', onClick: () => calls.push('delete') },
          ]}
          {...props}
        />
      </div>
    );
    return { calls, onClose, menu: screen.getByTestId('menu') };
  };

  it('is named by aria-label without drawing a heading', () => {
    const { menu } = setup({ 'aria-label': 'Scene actions' });
    expect(screen.getByRole('menu', { name: 'Scene actions' })).toBe(menu);
    expect(menu.firstElementChild?.tagName).toBe('BUTTON');
    expect(menu.textContent).toBe('EditDelete');
  });

  it('prefers aria-label over the title for the name, and still draws the title', () => {
    const { menu } = setup({ title: 'Scene 4', 'aria-label': 'Actions' });
    expect(menu.getAttribute('aria-label')).toBe('Actions');
    expect(menu.firstElementChild?.textContent).toBe('Scene 4');
  });

  it('draws compact rows and adds itemClassName to every entry', () => {
    const { menu } = setup({
      density: 'compact',
      itemClassName: 'nav-entry',
      cancelLabel: 'Cancel',
    });
    const buttons = Array.from(menu.querySelectorAll('button'));
    expect(buttons).toHaveLength(3);
    for (const button of buttons) {
      expect(button.className).toContain('px-3');
      expect(button.className).toContain('py-1.5');
      expect(button.className).not.toContain('px-4');
      expect(button.className).toContain('nav-entry');
    }
  });

  it('keeps the comfortable rows by default', () => {
    const { menu } = setup();
    expect(menu.querySelector('button')?.className).toContain('px-4 py-3');
  });

  it('says why it closed', () => {
    const { calls, menu } = setup({ cancelLabel: 'Cancel' });
    fireEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    expect(calls).toEqual(['close:select', 'edit']);
    fireEvent.click(screen.getByText('Cancel'));
    fireEvent.keyDown(menu, { key: 'Escape' });
    fireEvent.click(menu.parentElement as HTMLElement);
    expect(calls.slice(2)).toEqual([
      'close:cancel',
      'close:escape',
      'close:outside',
    ]);
  });

  it('takes outside presses on its backdrop by default', () => {
    const { menu } = setup();
    const backdrop = menu.parentElement as HTMLElement;
    expect(backdrop.style.pointerEvents).toBe('');
  });

  it('passThrough: an outside press closes it and still reaches its target', () => {
    const { calls, menu } = setup({ passThrough: true });
    const backdrop = menu.parentElement as HTMLElement;
    expect(backdrop.style.pointerEvents).toBe('none');
    expect(menu.style.pointerEvents).toBe('auto');
    const elsewhere = screen.getByTestId('elsewhere');
    fireEvent.pointerDown(elsewhere);
    fireEvent.click(elsewhere);
    expect(calls).toEqual(['close:outside', 'elsewhere']);
  });

  it('passThrough: a right click elsewhere closes it; one inside does not', () => {
    const { calls, menu } = setup({ passThrough: true });
    fireEvent.pointerDown(menu.querySelector('button') as HTMLElement);
    fireEvent.contextMenu(menu);
    expect(calls).toEqual([]);
    fireEvent.contextMenu(screen.getByTestId('elsewhere'));
    expect(calls).toEqual(['close:outside']);
  });

  it('passThrough: a right click elsewhere reopens it at the new point', () => {
    const Host = () => {
      const [at, setAt] = React.useState<{ x: number; y: number } | null>({
        x: 10,
        y: 20,
      });
      return (
        <div>
          <div
            data-testid='page'
            onContextMenu={event => {
              event.preventDefault();
              setAt({ x: event.clientX, y: event.clientY });
            }}
          />
          <ActionMenu
            open={at !== null}
            onClose={() => setAt(null)}
            anchor={at ?? { x: 0, y: 0 }}
            passThrough
            testID='menu'
            items={[{ label: 'Edit', onClick: () => undefined }]}
          />
        </div>
      );
    };
    render(<Host />);
    fireEvent.contextMenu(screen.getByTestId('page'), {
      clientX: 60,
      clientY: 70,
    });
    const menu = screen.getByTestId('menu');
    expect(menu.style.left).toBe('60px');
    expect(menu.style.top).toBe('70px');
  });

  it('does not pass through without an anchor', () => {
    render(
      <ActionMenu
        open
        onClose={() => undefined}
        passThrough
        testID='sheet'
        items={[{ label: 'Edit', onClick: () => undefined }]}
      />
    );
    const backdrop = screen.getByTestId('sheet').parentElement as HTMLElement;
    expect(backdrop.style.pointerEvents).toBe('');
  });
});

describe('Spinner tone="ink" (round 4)', () => {
  it('states no ring colour of its own, in light or dark', () => {
    render(<Spinner tone='ink' testID='ink' aria-hidden />);
    const names = screen.getByTestId('ink').className.split(/\s+/);
    expect(names).toContain('border-current');
    expect(names).toContain('border-t-transparent');
    expect(names).toContain('animate-spin');
    expect(names).toContain('border-2');
    expect(names.filter(name => name.startsWith('dark:'))).toEqual([]);
    expect(
      names.filter(name => /^border-(t-)?(gray|blue|muted|primary)/.test(name))
    ).toEqual([]);
  });

  it('keeps the variant ring for the default tone', () => {
    render(<Spinner testID='plain' />);
    expect(screen.getByTestId('plain').className).toContain('border-t-primary');
  });
});

describe('ScrollArea (round 4)', () => {
  it('hides the WebKit scrollbar with a rule of its own', () => {
    render(
      <ScrollArea hideScrollbar testID='area'>
        <p>content</p>
      </ScrollArea>
    );
    const area = screen.getByTestId('area');
    expect(area.getAttribute('data-scrollbar')).toBe('hidden');
    expect(area.style.scrollbarWidth).toBe('none');
    const rules = document.querySelectorAll(
      'style#sudobility-scroll-area-hide-scrollbar'
    );
    expect(rules).toHaveLength(1);
    expect(rules[0].textContent).toContain(
      '[data-scrollbar="hidden"]::-webkit-scrollbar'
    );
  });

  it('adds the rule once, and no attribute when the scrollbar shows', () => {
    render(
      <>
        <ScrollArea hideScrollbar>a</ScrollArea>
        <ScrollArea hideScrollbar>b</ScrollArea>
        <ScrollArea testID='shown'>c</ScrollArea>
      </>
    );
    expect(
      document.querySelectorAll('style#sudobility-scroll-area-hide-scrollbar')
    ).toHaveLength(1);
    expect(screen.getByTestId('shown').hasAttribute('data-scrollbar')).toBe(
      false
    );
  });

  it('centres a narrow content in a box at least as wide as the scroller', () => {
    render(
      <ScrollArea direction='horizontal' centerContent testID='area'>
        <p data-testid='strip'>strip</p>
      </ScrollArea>
    );
    const box = screen.getByTestId('strip').parentElement as HTMLElement;
    expect(box.getAttribute('data-slot')).toBe('scroll-area-content');
    expect(box.style.justifyContent).toBe('center');
    expect(box.style.minWidth).toBe('100%');
    expect(box.style.width).toBe('max-content');
    expect(box.parentElement).toBe(screen.getByTestId('area'));
  });

  it('adds no box without centerContent', () => {
    render(
      <ScrollArea testID='area'>
        <p data-testid='strip'>strip</p>
      </ScrollArea>
    );
    expect(screen.getByTestId('strip').parentElement).toBe(
      screen.getByTestId('area')
    );
  });
});

describe('Pressable onPointerCancel (round 4)', () => {
  it.each(['button', 'div'] as const)(
    'passes the modifier keys (as=%s)',
    as => {
      const onPointerCancel = vi.fn();
      render(
        <Pressable
          as={as}
          label='Key'
          testID='key'
          onPointerCancel={onPointerCancel}
        />
      );
      fireEvent.pointerCancel(screen.getByTestId('key'), { shiftKey: true });
      expect(onPointerCancel).toHaveBeenCalledWith({
        shiftKey: true,
        altKey: false,
        ctrlKey: false,
        metaKey: false,
      });
    }
  );
});

describe('Text pressRole (round 4)', () => {
  it('is a link and a tab stop by default', () => {
    render(
      <Text onClick={() => undefined} testID='text'>
        Edit
      </Text>
    );
    const text = screen.getByTestId('text');
    expect(text.getAttribute('role')).toBe('link');
    expect(text.getAttribute('tabindex')).toBe('0');
  });

  it('pressRole="none": a plain element that takes the press', () => {
    const onClick = vi.fn();
    render(
      <Text onClick={onClick} pressRole='none' testID='text' title='Synopsis'>
        Edit
      </Text>
    );
    const text = screen.getByTestId('text');
    expect(text.hasAttribute('role')).toBe(false);
    expect(text.hasAttribute('tabindex')).toBe(false);
    expect(text.className).not.toContain('cursor-pointer');
    fireEvent.click(text);
    expect(onClick).toHaveBeenCalledTimes(1);
    // Enter does not press it.
    fireEvent.keyDown(text, { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps an explicit role with pressRole="none"', () => {
    render(
      <Text
        onClick={() => undefined}
        pressRole='none'
        role='heading'
        testID='text'
      >
        Title
      </Text>
    );
    expect(screen.getByTestId('text').getAttribute('role')).toBe('heading');
  });
});

describe('Button link variant (round 4)', () => {
  it('uses the theme tokens only', () => {
    render(
      <Button variant='link' href='/file.png' download>
        Download
      </Button>
    );
    const names = screen
      .getByRole('link', { name: 'Download' })
      .className.split(/\s+/);
    expect(names).toContain('text-primary');
    expect(names).toContain('focus-visible:ring-ring');
    expect(names.filter(name => /(blue|gray)-\d/.test(name))).toEqual([]);
    expect(names.filter(name => name.startsWith('dark:'))).toEqual([]);
  });

  it('lets className take the colour', () => {
    render(
      <Button variant='link' className='text-foreground'>
        More
      </Button>
    );
    const names = screen
      .getByRole('button', { name: 'More' })
      .className.split(/\s+/);
    expect(names).toContain('text-foreground');
    expect(names).not.toContain('text-primary');
  });
});

describe('ReorderItem (round 4)', () => {
  const transfer = () => ({
    setData: vi.fn(),
    getData: () => '',
    effectAllowed: 'none',
    dropEffect: 'none',
  });

  it('draggable={false}: says so and starts no drag, but takes a drop', () => {
    const onReorder = vi.fn();
    const onDragStart = vi.fn();
    render(
      <ReorderList onReorder={onReorder}>
        <ReorderItem id='a' testID='a'>
          A
        </ReorderItem>
        <ReorderItem
          id='b'
          testID='b'
          draggable={false}
          onDragStart={onDragStart}
        >
          B
        </ReorderItem>
      </ReorderList>
    );
    const a = screen.getByTestId('a');
    const b = screen.getByTestId('b');
    expect(a.getAttribute('draggable')).toBe('true');
    expect(b.getAttribute('draggable')).toBe('false');
    const dataTransfer = transfer();
    fireEvent.dragStart(b, { dataTransfer });
    expect(dataTransfer.setData).not.toHaveBeenCalled();
    expect(onDragStart).not.toHaveBeenCalled();
    fireEvent.dragStart(a, { dataTransfer });
    fireEvent.dragOver(b, { dataTransfer });
    fireEvent.drop(b, { dataTransfer });
    expect(onReorder).toHaveBeenCalledWith('a', 'b', expect.anything());
  });

  it('dropMarker={false}: no data-active of its own, data-drop stays', () => {
    render(
      <ReorderList onReorder={() => undefined}>
        <ReorderItem id='a' testID='a'>
          A
        </ReorderItem>
        <ReorderItem id='b' testID='b' dropMarker={false}>
          B
        </ReorderItem>
        <ReorderItem id='c' testID='c'>
          C
        </ReorderItem>
      </ReorderList>
    );
    const dataTransfer = transfer();
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer });
    fireEvent.dragOver(screen.getByTestId('b'), { dataTransfer });
    const b = screen.getByTestId('b');
    expect(b.hasAttribute('data-active')).toBe(false);
    expect(b.hasAttribute('data-drop')).toBe(true);
    fireEvent.dragOver(screen.getByTestId('c'), { dataTransfer });
    expect(screen.getByTestId('c').getAttribute('data-active')).toBe('true');
    fireEvent.dragEnd(screen.getByTestId('a'));
  });
});

describe('CodeBlock (round 4)', () => {
  it('draws host icons, and the copied one after copying', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.resolve() },
      configurable: true,
    });
    render(
      <CodeBlock
        code='bun add x'
        title='Install'
        testID='block'
        copyIcon={<i data-testid='copy-icon' />}
        copiedIcon={<i data-testid='copied-icon' />}
      />
    );
    expect(screen.getByTestId('copy-icon')).toBeTruthy();
    expect(screen.queryByTestId('copied-icon')).toBeNull();
    fireEvent.click(screen.getByTestId('block-copy'));
    await waitFor(() => expect(screen.getByTestId('copied-icon')).toBeTruthy());
    expect(screen.queryByTestId('copy-icon')).toBeNull();
  });

  it('says emptyText when there is no code', () => {
    render(<CodeBlock code='' emptyText='Nothing yet' />);
    expect(screen.getByText('Nothing yet')).toBeTruthy();
  });

  it('keeps its default words without emptyText', () => {
    render(<CodeBlock code='' />);
    expect(screen.getByText('No code to display')).toBeTruthy();
  });

  it('emptyText="": the block itself, empty', () => {
    render(<CodeBlock code='' emptyText='' title='Fetch' testID='block' />);
    const block = screen.getByTestId('block');
    expect(screen.queryByText('No code to display')).toBeNull();
    expect(block.querySelector('pre code')?.textContent).toBe('');
    expect(screen.getByText('Fetch')).toBeTruthy();
  });

  it('scrolls sideways with a thin scrollbar', () => {
    render(<CodeBlock code='x' testID='block' />);
    const scroller = screen.getByTestId('block').querySelector('pre')
      ?.parentElement as HTMLElement;
    expect(scroller.style.scrollbarWidth).toBe('thin');
  });
});

describe('GraphSurface (round 4)', () => {
  const nodes: GraphNode[] = [
    { id: 'a', x: 0, y: 0, width: 100, height: 40, 'aria-label': 'Node A' },
    { id: 'b', x: 200, y: 100, width: 100, height: 40 },
  ];
  const setup = (
    props: Partial<React.ComponentProps<typeof GraphSurface>> = {}
  ) => {
    // The viewport has a size from the start (the minimap measures it).
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(
        () => ({ left: 0, top: 0, width: 400, height: 200 }) as DOMRect
      );
    const onNodePress = vi.fn();
    const onBackgroundPress = vi.fn();
    render(
      <GraphSurface
        testID='graph'
        nodes={nodes}
        edges={[]}
        width={300}
        height={140}
        viewportHeight={200}
        renderNode={node => <span>{node.id}</span>}
        onNodePress={onNodePress}
        onBackgroundPress={onBackgroundPress}
        {...props}
      />
    );
    const surface = screen.getByTestId('graph');
    const layer = surface.querySelector('[data-graph-layer]') as HTMLElement;
    return {
      surface,
      layer,
      onNodePress,
      onBackgroundPress,
      restore: () => rect.mockRestore(),
    };
  };

  it('lays the minimap out around the drawing and the part in view', () => {
    const layout = graphMinimapLayout(
      { width: 400, height: 200 },
      { zoom: 1, x: 0, y: 0 },
      { width: 200, height: 100 },
      { width: 210, height: 110 },
      5
    );
    expect(layout.scale).toBe(0.5);
    expect(layout.originX).toBe(5);
    expect(layout.originY).toBe(5);
    expect(layout.visible).toEqual({ x: 5, y: 5, width: 100, height: 50 });
    // Panned past the drawing's left edge: the map grows to hold the view.
    const panned = graphMinimapLayout(
      { width: 400, height: 200 },
      { zoom: 1, x: 100, y: 0 },
      { width: 200, height: 100 },
      { width: 210, height: 110 },
      5
    );
    expect(panned.scale).toBe(0.4);
    expect(panned.visible?.x).toBe(5);
    expect(panned.originX).toBe(45);
    // No viewport size yet: the drawing alone.
    expect(
      graphMinimapLayout(
        { width: 400, height: 200 },
        { zoom: 1, x: 0, y: 0 },
        { width: 0, height: 0 },
        { width: 210, height: 110 }
      ).visible
    ).toBeNull();
  });

  it('draws no minimap by default', () => {
    const { surface, restore } = setup();
    expect(surface.querySelector('[data-graph-minimap]')).toBeNull();
    restore();
  });

  it('draws a minimap with every node and the part in view', () => {
    const { surface, restore } = setup({
      minimap: true,
      minimapClassName: 'max-sm:hidden',
      minimapLabel: 'Overview',
    });
    const map = surface.querySelector('[data-graph-minimap]') as HTMLElement;
    expect(map.getAttribute('aria-label')).toBe('Overview');
    expect(map.className).toContain('right-2');
    expect(map.className).toContain('bottom-2');
    expect(map.className).toContain('max-sm:hidden');
    expect(map.hasAttribute('data-nopan')).toBe(true);
    expect(map.querySelectorAll('[data-minimap-node]')).toHaveLength(2);
    const view = map.querySelector('[data-minimap-view]') as Element;
    // 400 x 200 viewport over a 340 x 180 drawing: 190 / 400 per unit.
    expect(Number(view.getAttribute('width'))).toBeCloseTo(190);
    expect(Number(view.getAttribute('height'))).toBeCloseTo(95);
    restore();
  });

  it('pans the view by a drag in the minimap, and not the page under it', () => {
    const { surface, layer, onBackgroundPress, restore } = setup({
      minimap: true,
    });
    const map = surface.querySelector('[data-graph-minimap]') as HTMLElement;
    fireEvent.pointerDown(map, { pointerId: 1, clientX: 300, clientY: 150 });
    fireEvent.pointerMove(map, { pointerId: 1, clientX: 319, clientY: 150 });
    fireEvent.pointerUp(map, { pointerId: 1, clientX: 319, clientY: 150 });
    // 19 minimap pixels at 0.475 per unit: 40 units, the other way.
    const moved = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(
      layer.style.transform
    );
    expect(Number(moved?.[1])).toBeCloseTo(-40);
    expect(Number(moved?.[2])).toBeCloseTo(0);
    fireEvent.click(map);
    expect(onBackgroundPress).not.toHaveBeenCalled();
    restore();
  });

  it('zooms about the middle of the view with the wheel over the minimap', () => {
    const { surface, layer, restore } = setup({ minimap: true, maxZoom: 2 });
    const map = surface.querySelector('[data-graph-minimap]') as HTMLElement;
    fireEvent.wheel(map, { deltaY: -5000, clientX: 390, clientY: 190 });
    expect(layer.style.transform).toBe('translate(-200px, -100px) scale(2)');
    restore();
  });

  it('does not zoom on a double click unless asked', () => {
    const { surface, restore } = setup();
    fireEvent.doubleClick(surface, { clientX: 100, clientY: 50 });
    expect(surface.getAttribute('data-zoom')).toBe('1');
    restore();
  });

  it('doubleClickZoom: zooms in around the pointer, out with Shift', () => {
    const { surface, layer, restore } = setup({
      doubleClickZoom: true,
      maxZoom: 4,
    });
    fireEvent.doubleClick(surface, { clientX: 100, clientY: 50 });
    expect(layer.style.transform).toBe('translate(-100px, -50px) scale(2)');
    fireEvent.doubleClick(surface, {
      clientX: 100,
      clientY: 50,
      shiftKey: true,
    });
    expect(layer.style.transform).toBe('translate(0px, 0px) scale(1)');
    restore();
  });

  it('doubleClickZoom: not on the controls', () => {
    const { surface, restore } = setup({
      doubleClickZoom: true,
      controls: true,
    });
    fireEvent.doubleClick(screen.getByRole('button', { name: 'Fit view' }));
    expect(surface.getAttribute('data-zoom')).not.toBe('2');
    restore();
  });

  it('zooms with two fingers about their middle, and presses nothing after', () => {
    const { surface, layer, onNodePress, restore } = setup({ maxZoom: 4 });
    const a = screen.getByRole('button', { name: 'Node A' });
    const touch = { pointerType: 'touch' };
    fireEvent.pointerDown(a, {
      ...touch,
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });
    fireEvent.pointerDown(surface, {
      ...touch,
      pointerId: 2,
      clientX: 200,
      clientY: 100,
    });
    // The fingers move apart to twice the distance, about (150, 100).
    fireEvent.pointerMove(surface, {
      ...touch,
      pointerId: 1,
      clientX: 50,
      clientY: 100,
    });
    fireEvent.pointerMove(surface, {
      ...touch,
      pointerId: 2,
      clientX: 250,
      clientY: 100,
    });
    expect(layer.style.transform).toBe('translate(-150px, -100px) scale(2)');
    fireEvent.pointerUp(surface, { ...touch, pointerId: 2 });
    fireEvent.pointerUp(a, { ...touch, pointerId: 1 });
    fireEvent.click(a);
    expect(onNodePress).not.toHaveBeenCalled();
    restore();
  });

  it('does not pinch when not zoomable', () => {
    const { surface, restore } = setup({ zoomable: false });
    const touch = { pointerType: 'touch' };
    fireEvent.pointerDown(surface, {
      ...touch,
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });
    fireEvent.pointerDown(surface, {
      ...touch,
      pointerId: 2,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerMove(surface, {
      ...touch,
      pointerId: 2,
      clientX: 300,
      clientY: 100,
    });
    expect(surface.getAttribute('data-zoom')).toBe('1');
    restore();
  });

  it('reports the view and takes a handle', () => {
    const onViewChange = vi.fn<(view: GraphView) => void>();
    const handle = React.createRef<GraphSurfaceHandle>();
    const { surface, layer, restore } = setup({ onViewChange, handle });
    expect(onViewChange).not.toHaveBeenCalled();
    act(() => handle.current?.setView({ zoom: 9, x: -10, y: 5 }));
    expect(layer.style.transform).toBe('translate(-10px, 5px) scale(2)');
    expect(onViewChange).toHaveBeenLastCalledWith({ zoom: 2, x: -10, y: 5 });
    act(() => handle.current?.zoomOut());
    expect(Number(surface.getAttribute('data-zoom'))).toBeCloseTo(1.667, 3);
    act(() => handle.current?.zoomIn());
    expect(surface.getAttribute('data-zoom')).toBe('2');
    act(() => handle.current?.fitView());
    // 340 x 180 in 400 x 200 with a tenth around it: 160 / 180.
    const fitted = onViewChange.mock.calls.at(-1)?.[0];
    expect(fitted?.zoom).toBeCloseTo(160 / 180);
    expect(fitted?.y).toBeCloseTo(20);
    restore();
  });
});

describe('round 4 exports', () => {
  it('exports the shared names from the package root', () => {
    expect(components.GraphSurface).toBe(GraphSurface);
    expect(components.ActionMenu).toBe(ActionMenu);
  });
});

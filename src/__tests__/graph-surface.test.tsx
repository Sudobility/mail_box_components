import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  GraphSurface,
  type GraphEdge,
  type GraphNode,
} from '../ui/graph-surface';
import {
  clampGraphZoom,
  fitGraphView,
  routeGraphEdge,
} from '../lib/graph-surface.shared';

const nodes: GraphNode[] = [
  { id: 'a', x: 0, y: 0, width: 100, height: 40, 'aria-label': 'Node A' },
  { id: 'b', x: 200, y: 100, width: 100, height: 40, testID: 'node-b' },
];
const edges: GraphEdge[] = [
  { id: 'a-b', source: 'a', target: 'b', label: 'token', dashed: true },
  { id: 'lit', source: 'a', target: 'b', className: 'text-info', raised: true },
  { id: 'lost', source: 'a', target: 'nowhere' },
];

const setup = (
  props: Partial<React.ComponentProps<typeof GraphSurface>> = {}
) => {
  const handlers = {
    onNodePress: vi.fn(),
    onNodeHover: vi.fn(),
    onBackgroundPress: vi.fn(),
  };
  const view = render(
    <GraphSurface
      testID='graph'
      nodes={nodes}
      edges={edges}
      width={300}
      height={140}
      viewportHeight={200}
      renderNode={node => <span>{`content ${node.id}`}</span>}
      {...handlers}
      {...props}
    />
  );
  const surface = screen.getByTestId('graph');
  surface.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 400, height: 200 }) as DOMRect;
  const layer = surface.querySelector('[data-graph-layer]') as HTMLElement;
  return { surface, layer, ...handlers, ...view };
};

describe('graph geometry', () => {
  const a = { x: 0, y: 0, width: 100, height: 40 };
  const b = { x: 200, y: 100, width: 100, height: 40 };

  it('routes right-angled steps from the right side to the left side', () => {
    const route = routeGraphEdge(a, b, 'step');
    expect(route.d).toBe('M100 20 L150 20 L150 120 L200 120');
    expect(route.labelX).toBe(150);
    expect(route.labelY).toBe(70);
    expect(route.arrow).toBe('M200 120 L192 124 L192 116 Z');
  });

  it('rounds the corners of a smoothstep route', () => {
    expect(routeGraphEdge(a, b, 'smoothstep').d).toBe(
      'M100 20 L140 20 Q150 20 150 30 L150 110 Q150 120 160 120 L200 120'
    );
  });

  it('goes round below when the target is not to the right', () => {
    const route = routeGraphEdge(b, a, 'step');
    expect(route.d).toBe('M300 120 L314 120 L314 154 L-14 154 L-14 20 L0 20');
    expect(route.labelY).toBe(154);
  });

  it('draws straight and curved routes', () => {
    expect(routeGraphEdge(a, b, 'straight').d).toBe('M100 20 L200 120');
    expect(routeGraphEdge(a, b, 'bezier').d).toBe(
      'M100 20 C150 20 150 120 200 120'
    );
  });

  it('transposes a vertical graph', () => {
    const below = { x: 0, y: 100, width: 100, height: 40 };
    const route = routeGraphEdge(a, below, 'step', 'vertical');
    expect(route.d).toBe('M50 40 L50 70 L50 70 L50 100');
    expect(route.arrow).toBe('M50 100 L46 92 L54 92 Z');
  });

  it('fits a drawing in a viewport between the zoom limits', () => {
    expect(
      fitGraphView({ width: 800, height: 200 }, { width: 400, height: 400 })
    ).toEqual({ zoom: 0.5, x: 0, y: 150 });
    expect(
      fitGraphView({ width: 100, height: 100 }, { width: 400, height: 400 })
    ).toEqual({ zoom: 1, x: 150, y: 150 });
    expect(clampGraphZoom(5, 0.2, 2)).toBe(2);
  });
});

describe('GraphSurface', () => {
  it('places the nodes and renders their content', () => {
    const { surface } = setup();
    const b = screen.getByTestId('node-b');
    expect(b.getAttribute('data-node-id')).toBe('b');
    expect(b.style.left).toBe('220px');
    expect(b.style.top).toBe('120px');
    expect(b.style.width).toBe('100px');
    expect(screen.getByText('content a')).toBeTruthy();
    expect(surface.style.height).toBe('200px');
  });

  it('draws the edges whose ends exist, raised ones last', () => {
    const { surface } = setup();
    const drawn = [...surface.querySelectorAll('[data-edge-id]')];
    expect(drawn.map(g => g.getAttribute('data-edge-id'))).toEqual([
      'a-b',
      'lit',
    ]);
    expect(drawn[0].getAttribute('class')).toBe('text-muted-foreground');
    expect(drawn[1].getAttribute('class')).toBe('text-info');
    const line = drawn[0].querySelector('path')!;
    expect(line.getAttribute('stroke')).toBe('currentColor');
    expect(line.getAttribute('stroke-dasharray')).toBe('6 4');
    expect(drawn[0].querySelectorAll('path')).toHaveLength(2);
    expect(surface.querySelector('[data-edge-label="a-b"]')?.textContent).toBe(
      'token'
    );
  });

  it('presses a node, by click and by keyboard when it has a name', () => {
    const { onNodePress, onBackgroundPress } = setup();
    const a = screen.getByRole('button', { name: 'Node A' });
    fireEvent.click(a);
    expect(onNodePress).toHaveBeenCalledWith(nodes[0], false);
    fireEvent.keyDown(a, { key: 'Enter' });
    expect(onNodePress).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('node-b').getAttribute('role')).toBeNull();
    expect(onBackgroundPress).not.toHaveBeenCalled();
  });

  it('reports hover and a press on the background', () => {
    const { surface, onNodeHover, onBackgroundPress } = setup();
    const b = screen.getByTestId('node-b');
    fireEvent.mouseEnter(b);
    expect(onNodeHover).toHaveBeenLastCalledWith(nodes[1]);
    fireEvent.mouseLeave(b);
    expect(onNodeHover).toHaveBeenLastCalledWith(null);
    fireEvent.click(surface);
    expect(onBackgroundPress).toHaveBeenCalledTimes(1);
  });

  it('pans on a drag and swallows the click that ends it', () => {
    const { surface, layer, onNodePress } = setup();
    const a = screen.getByRole('button', { name: 'Node A' });
    fireEvent.pointerDown(a, { pointerId: 1, clientX: 50, clientY: 50 });
    fireEvent.pointerMove(a, { pointerId: 1, clientX: 80, clientY: 60 });
    expect(layer.style.transform).toBe('translate(30px, 10px) scale(1)');
    fireEvent.pointerUp(a, { pointerId: 1, clientX: 80, clientY: 60 });
    fireEvent.click(a);
    expect(onNodePress).not.toHaveBeenCalled();
    // A press that did not move is a click.
    fireEvent.pointerDown(a, { pointerId: 2, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(a, { pointerId: 2, clientX: 51, clientY: 50 });
    fireEvent.click(a);
    expect(onNodePress).toHaveBeenCalledTimes(1);
    expect(surface.getAttribute('data-zoom')).toBe('1');
  });

  it('zooms around the pointer with the wheel, within the limits', () => {
    const { surface, layer } = setup({ maxZoom: 1.5 });
    fireEvent.wheel(surface, { deltaY: -5000, clientX: 100, clientY: 100 });
    expect(surface.getAttribute('data-zoom')).toBe('1.5');
    expect(layer.style.transform).toBe('translate(-50px, -50px) scale(1.5)');
  });

  it('does not zoom with the wheel when not zoomable', () => {
    const { surface } = setup({ zoomable: false });
    fireEvent.wheel(surface, { deltaY: -500 });
    expect(surface.getAttribute('data-zoom')).toBe('1');
  });

  it('zooms and fits with the controls', () => {
    const { surface, layer } = setup({ controls: true });
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(surface.getAttribute('data-zoom')).toBe('1.2');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(surface.getAttribute('data-zoom')).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: 'Fit view' }));
    // 340 x 180 in 400 x 200 with a tenth around: zoom 160 / 180.
    expect(surface.getAttribute('data-zoom')).toBe('0.889');
    expect(layer.style.transform).toContain('scale(0.888');
  });

  it('draws the dot grid on request', () => {
    const { surface } = setup({ background: 'dots' });
    expect(surface.style.backgroundSize).toBe('20px 20px');
  });
});

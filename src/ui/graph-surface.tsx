import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '../lib/utils';
import {
  clampGraphZoom,
  fitGraphView,
  graphMinimapLayout,
  routeGraphEdge,
  type GraphDirection,
  type GraphEdge,
  type GraphEdgeRouting,
  type GraphNode,
  type GraphSurfaceHandle,
  type GraphView,
} from '../lib/graph-surface.shared';

export type {
  GraphDirection,
  GraphEdge,
  GraphEdgeRouting,
  GraphNode,
  GraphSurfaceHandle,
  GraphView,
} from '../lib/graph-surface.shared';

/**
 * GraphSurface: a node graph that pans and zooms. The caller lays the graph
 * out (every node has a position and a size, in the drawing's own units) and
 * renders each node's content; the surface places the nodes, draws the edges
 * between them (right-angled, rounded, straight or curved; dashed; labelled;
 * an arrowhead at the target) and moves the view.
 *
 * One interface on both platforms (the React Native twin in
 * `@sudobility/components-rn` takes the same props):
 *
 * - **Web (this file):** a clipped viewport of `viewportHeight` over a layer
 *   moved with a CSS transform. Dragging anywhere pans (a press that did not
 *   move is still a click), the wheel zooms around the pointer (`zoomable`),
 *   two fingers pinch (`zoomable` too), a double click zooms in
 *   (`doubleClickZoom`; with Shift, out), `minimap` draws a small map of
 *   the whole drawing in the bottom-right corner (drag in it to move the
 *   view), `fitView` shows the whole drawing when first laid out, and
 *   `controls` adds zoom in / zoom out / fit buttons. Edges are one `<svg>` of paths in
 *   `currentColor`, coloured by each edge's text colour class. A node is a
 *   `<div data-node-id>`; with an `aria-label` and an `onNodePress` it is a
 *   focusable `role="button"` (Enter and Space press it). `onNodeHover`
 *   follows the mouse.
 * - **React Native:** two nested scroll views pan; zoom is by two fingers
 *   (`zoomable`), the `controls` buttons and `fitView` (no wheel, no double
 *   press); the `minimap` is drawn and takes no touch; `onNodeHover` is
 *   never called and `background` is ignored.
 *
 * `onNodePress` gets `hover`: whether the pointer can hover (a mouse). On a
 * touch screen it is false, so the caller can make the first press focus a
 * node and the second open it.
 *
 * @example
 * ```tsx
 * <GraphSurface
 *   nodes={nodes}
 *   edges={edges}
 *   width={graph.width}
 *   height={graph.height}
 *   viewportHeight={400}
 *   renderNode={node => <Tile node={byId.get(node.id)} />}
 *   onNodePress={node => open(node.id)}
 *   fitView
 *   controls
 * />
 * ```
 */
export interface GraphSurfaceProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** The content of a node; it fills the node's box. */
  renderNode: (node: GraphNode) => React.ReactNode;
  /** The size of the drawing, in its own units. */
  width: number;
  height: number;
  /** The height of the viewport, in CSS pixels / points. */
  viewportHeight: number;
  /** Room around the drawing, in its own units. Default 20. */
  padding?: number;
  /** The routing of an edge that names none. Default `smoothstep`. */
  routing?: GraphEdgeRouting;
  /**
   * `horizontal`: edges leave a node's right side and enter the target's
   * left. `vertical`: bottom to top. Default `horizontal`.
   */
  direction?: GraphDirection;
  /** A press on a node. `hover`: the pointer can hover (a mouse). */
  onNodePress?: (node: GraphNode, hover: boolean) => void;
  /**
   * The node under the mouse, `null` when it leaves. React Native never
   * calls it.
   */
  onNodeHover?: (node: GraphNode | null) => void;
  /** A press on the drawing outside every node. */
  onBackgroundPress?: () => void;
  /**
   * Zoom with the wheel or a trackpad pinch (web) and with two fingers on a
   * touch screen (both platforms). `false` leaves the `controls`, the
   * `handle` and `fitView`. Default true.
   */
  zoomable?: boolean;
  /**
   * A double click zooms in around the pointer (×2; with Shift held, out).
   * Web only: React Native ignores it. Default false.
   */
  doubleClickZoom?: boolean;
  /**
   * A small map of the whole drawing in the bottom-right corner, with the
   * part in view outlined. Web: dragging in it moves the view and the wheel
   * over it zooms about the view's centre. React Native: drawn only.
   * Default false.
   */
  minimap?: boolean;
  /** Classes added to the minimap (`max-sm:hidden` to drop it on phones). */
  minimapClassName?: string;
  /** The minimap's accessible name. Default `'Minimap'`. */
  minimapLabel?: string;
  /**
   * The view changed (a pan, a zoom, a fit): the zoom and the offset of the
   * drawing's top-left corner in the viewport.
   */
  onViewChange?: (view: GraphView) => void;
  /** A handle on the surface: `setView`, `fitView`, `zoomIn`, `zoomOut`. */
  handle?: React.Ref<GraphSurfaceHandle>;
  /** Zoom limits. Defaults 0.2 and 2. */
  minZoom?: number;
  maxZoom?: number;
  /**
   * Show the whole drawing, centred, when first laid out (zoom kept between
   * 0.5 and 1). Without it the view starts at the top-left corner, zoom 1.
   */
  fitView?: boolean;
  /** Zoom in / zoom out / fit buttons in the bottom-left corner. */
  controls?: boolean;
  /** Accessible names of the `controls` buttons. */
  zoomInLabel?: string;
  zoomOutLabel?: string;
  fitViewLabel?: string;
  /** `dots`: a dot grid behind the drawing (web; React Native ignores it). */
  background?: 'none' | 'dots';
  /** The accessible name of the surface. */
  'aria-label'?: string;
  className?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

/** A pointer that moved less than this pressed; more, it panned. */
const PAN_SLOP = 4;
const ZOOM_STEP = 1.2;
const DOUBLE_CLICK_ZOOM = 2;
const GRID = 20;
const MINIMAP = { width: 200, height: 150 };

const canHover = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(hover: hover)').matches;

interface ActivePan {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  moved: boolean;
}

/** Two fingers down: the last distance between them and their middle. */
interface ActivePinch {
  distance: number;
  midX: number;
  midY: number;
}

export const GraphSurface: React.FC<GraphSurfaceProps> = ({
  nodes,
  edges,
  renderNode,
  width,
  height,
  viewportHeight,
  padding = 20,
  routing = 'smoothstep',
  direction = 'horizontal',
  onNodePress,
  onNodeHover,
  onBackgroundPress,
  zoomable = true,
  doubleClickZoom = false,
  minimap = false,
  minimapClassName,
  minimapLabel = 'Minimap',
  onViewChange,
  handle,
  minZoom = 0.2,
  maxZoom = 2,
  fitView = false,
  controls = false,
  zoomInLabel = 'Zoom in',
  zoomOutLabel = 'Zoom out',
  fitViewLabel = 'Fit view',
  background = 'none',
  'aria-label': ariaLabel,
  className,
  testID,
}) => {
  const viewport = useRef<HTMLDivElement | null>(null);
  const [view, setView] = useState<GraphView>({ zoom: 1, x: 0, y: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const pan = useRef<ActivePan | null>(null);
  // The pointers that are down (a touch screen's fingers), for the pinch.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<ActivePinch | null>(null);
  // The viewport's size, for the minimap's outline of what is in view.
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const node = viewport.current;
    if (!node || !minimap) return undefined;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      setSize(current =>
        current.width === rect.width && current.height === rect.height
          ? current
          : { width: rect.width, height: rect.height }
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [minimap]);

  const viewChange = useRef(onViewChange);
  viewChange.current = onViewChange;
  const reported = useRef<GraphView | null>(null);
  useEffect(() => {
    // Not for the initial view: only what moved it.
    if (reported.current === null) {
      reported.current = view;
      return;
    }
    if (reported.current === view) return;
    reported.current = view;
    viewChange.current?.(view);
  }, [view]);
  // A pan ends in a click on whatever is under the pointer: swallow it.
  const swallowClick = useRef(false);

  const contentWidth = width + padding * 2;
  const contentHeight = height + padding * 2;

  const fit = useCallback(() => {
    const node = viewport.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    setView(
      fitGraphView(
        { width: contentWidth, height: contentHeight },
        { width: rect.width, height: rect.height },
        { padding: 0.1 }
      )
    );
  }, [contentWidth, contentHeight]);

  // Fits once, when the viewport first has a size.
  const fitted = useRef(false);
  useEffect(() => {
    if (!fitView || fitted.current) return;
    const node = viewport.current;
    if (!node || node.getBoundingClientRect().width <= 0) return;
    fitted.current = true;
    fit();
  }, [fitView, fit]);

  const zoomAt = useCallback(
    (factor: number, cx: number, cy: number) => {
      setView(current => {
        const zoom = clampGraphZoom(current.zoom * factor, minZoom, maxZoom);
        const ratio = zoom / current.zoom;
        return {
          zoom,
          x: cx - (cx - current.x) * ratio,
          y: cy - (cy - current.y) * ratio,
        };
      });
    },
    [minZoom, maxZoom]
  );

  const zoomCentre = useCallback(
    (factor: number) => {
      const rect = viewport.current?.getBoundingClientRect();
      zoomAt(factor, (rect?.width ?? 0) / 2, (rect?.height ?? 0) / 2);
    },
    [zoomAt]
  );

  useImperativeHandle(
    handle,
    () => ({
      setView: next =>
        setView({
          zoom: clampGraphZoom(next.zoom, minZoom, maxZoom),
          x: next.x,
          y: next.y,
        }),
      fitView: fit,
      zoomIn: () => zoomCentre(ZOOM_STEP),
      zoomOut: () => zoomCentre(1 / ZOOM_STEP),
    }),
    [fit, zoomCentre, minZoom, maxZoom]
  );

  // React's wheel listener is passive: the page would scroll under the zoom.
  useEffect(() => {
    const node = viewport.current;
    if (!node || !zoomable) return undefined;
    const onWheel = (raw: Event) => {
      const event = raw as Event & {
        deltaY: number;
        ctrlKey: boolean;
        clientX: number;
        clientY: number;
      };
      event.preventDefault();
      const rect = node.getBoundingClientRect();
      // A pinch arrives as a ctrl+wheel with small deltas: make it count.
      const speed = event.ctrlKey ? 0.01 : 0.002;
      // Over the minimap the zoom is about the middle of the view.
      const onMap = !!(event.target as HTMLElement | null)?.closest?.(
        '[data-graph-minimap]'
      );
      zoomAt(
        Math.exp(-event.deltaY * speed),
        onMap ? rect.width / 2 : event.clientX - rect.left,
        onMap ? rect.height / 2 : event.clientY - rect.top
      );
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [zoomable, zoomAt]);

  const byId = useMemo(
    () => new Map(nodes.map(node => [node.id, node])),
    [nodes]
  );

  const routes = useMemo(() => {
    const drawn = [];
    for (const edge of edges) {
      const source = byId.get(edge.source);
      const target = byId.get(edge.target);
      if (!source || !target) continue;
      drawn.push({
        edge,
        route: routeGraphEdge(
          source,
          target,
          edge.routing ?? routing,
          direction
        ),
      });
    }
    // Raised edges last, so they are drawn over the others.
    return drawn.sort(
      (a, b) => Number(!!a.edge.raised) - Number(!!b.edge.raised)
    );
  }, [edges, byId, routing, direction]);

  const swallowNextClick = () => {
    swallowClick.current = true;
    // The click, if one follows, comes before this timer.
    setTimeout(() => {
      swallowClick.current = false;
    }, 0);
  };

  /** The two fingers' distance and middle, in the viewport. */
  const pinchOf = (): ActivePinch | null => {
    const [a, b] = Array.from(pointers.current.values());
    if (!a || !b) return null;
    const rect = viewport.current?.getBoundingClientRect();
    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      midX: (a.x + b.x) / 2 - (rect?.left ?? 0),
      midY: (a.y + b.y) / 2 - (rect?.top ?? 0),
    };
  };

  const endPan = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pinch.current && pointers.current.size < 2) {
      // The finger that stays does not press what is under it, nor pan
      // from where it went down.
      pinch.current = null;
      swallowNextClick();
    }
    const active = pan.current;
    if (!active || active.pointerId !== e.pointerId) return;
    pan.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (active.moved) swallowNextClick();
  };

  // The minimap: the drawing and the part in view, fitted in its box.
  const map = minimap
    ? graphMinimapLayout(
        { width: contentWidth, height: contentHeight },
        view,
        size,
        MINIMAP
      )
    : null;
  const mapDrag = useRef<{ pointerId: number; x: number; y: number } | null>(
    null
  );

  const controlClass =
    'flex h-7 w-7 items-center justify-center border-b border-border bg-card text-sm text-foreground last:border-b-0 hover:bg-muted';

  return (
    <div
      ref={viewport}
      role={ariaLabel ? 'group' : undefined}
      aria-label={ariaLabel}
      data-testid={testID}
      data-zoom={Math.round(view.zoom * 1000) / 1000}
      className={cn(
        'relative select-none overflow-hidden text-border',
        className
      )}
      style={{
        height: viewportHeight,
        touchAction: 'none',
        cursor: 'grab',
        ...(background === 'dots'
          ? {
              backgroundImage:
                'radial-gradient(currentColor 1px, transparent 1px)',
              backgroundSize: `${GRID * view.zoom}px ${GRID * view.zoom}px`,
              backgroundPosition: `${view.x}px ${view.y}px`,
            }
          : null),
      }}
      onPointerDown={e => {
        if (e.button > 0) return;
        const target = e.target as HTMLElement;
        // The controls, and anything a node marks `data-nopan`, keep the press.
        if (target.closest?.('[data-nopan]')) return;
        // A mouse is one pointer, and its release outside the viewport is
        // not heard: only fingers (and pens) are counted.
        if (e.pointerType !== 'mouse') {
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        if (zoomable && pointers.current.size === 2) {
          // A second finger: the pan becomes a pinch.
          pan.current = null;
          pinch.current = pinchOf();
          return;
        }
        if (pan.current || pinch.current) return;
        pan.current = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          originX: viewRef.current.x,
          originY: viewRef.current.y,
          moved: false,
        };
      }}
      onPointerMove={e => {
        if (pointers.current.has(e.pointerId)) {
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        const last = pinch.current;
        if (last) {
          const now = pinchOf();
          if (!now || last.distance <= 0 || now.distance <= 0) return;
          pinch.current = now;
          setView(current => {
            const zoom = clampGraphZoom(
              (current.zoom * now.distance) / last.distance,
              minZoom,
              maxZoom
            );
            const ratio = zoom / current.zoom;
            // The drawing point under the fingers' middle stays under it.
            return {
              zoom,
              x: now.midX - (last.midX - current.x) * ratio,
              y: now.midY - (last.midY - current.y) * ratio,
            };
          });
          return;
        }
        const active = pan.current;
        if (!active || active.pointerId !== e.pointerId) return;
        const dx = e.clientX - active.startX;
        const dy = e.clientY - active.startY;
        if (!active.moved) {
          if (Math.hypot(dx, dy) < PAN_SLOP) return;
          active.moved = true;
          // Absent in some test environments; the pan still works inside
          // the viewport without it.
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }
        setView(current => ({
          ...current,
          x: active.originX + dx,
          y: active.originY + dy,
        }));
      }}
      onPointerUp={endPan}
      onPointerCancel={endPan}
      onClickCapture={e => {
        if (!swallowClick.current) return;
        swallowClick.current = false;
        e.stopPropagation();
        e.preventDefault();
      }}
      onClick={e => {
        const target = e.target as HTMLElement;
        if (target.closest?.('[data-node-id], [data-nopan]')) return;
        onBackgroundPress?.();
      }}
      onDoubleClick={
        doubleClickZoom
          ? e => {
              const target = e.target as HTMLElement;
              if (target.closest?.('[data-nopan]')) return;
              const rect = e.currentTarget.getBoundingClientRect();
              zoomAt(
                e.shiftKey ? 1 / DOUBLE_CLICK_ZOOM : DOUBLE_CLICK_ZOOM,
                e.clientX - rect.left,
                e.clientY - rect.top
              );
            }
          : undefined
      }
    >
      <div
        data-graph-layer=''
        className='absolute left-0 top-0'
        style={{
          width: contentWidth,
          height: contentHeight,
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
          transformOrigin: '0 0',
        }}
      >
        <svg
          aria-hidden='true'
          className='pointer-events-none absolute left-0 top-0 overflow-visible'
          width={contentWidth}
          height={contentHeight}
          viewBox={`${-padding} ${-padding} ${contentWidth} ${contentHeight}`}
        >
          {routes.map(({ edge, route }) => (
            <g
              key={edge.id}
              data-edge-id={edge.id}
              className={edge.className ?? 'text-muted-foreground'}
              opacity={edge.opacity}
            >
              <path
                d={route.d}
                fill='none'
                stroke='currentColor'
                strokeWidth={edge.strokeWidth ?? 1.25}
                strokeDasharray={edge.dashed ? '6 4' : undefined}
              />
              {edge.arrow !== false ? (
                <path d={route.arrow} fill='currentColor' stroke='none' />
              ) : null}
            </g>
          ))}
        </svg>
        {routes.map(({ edge, route }) =>
          edge.label ? (
            <div
              key={edge.id}
              data-edge-label={edge.id}
              className='pointer-events-none absolute whitespace-nowrap bg-background px-1 text-foreground'
              style={{
                left: padding + route.labelX,
                top: padding + route.labelY,
                transform: 'translate(-50%, -50%)',
                fontSize: 10,
                lineHeight: '14px',
                opacity: edge.opacity,
              }}
            >
              {edge.label}
            </div>
          ) : null
        )}
        {nodes.map(node => {
          const button = !!onNodePress && node['aria-label'] !== undefined;
          const press = () => onNodePress?.(node, canHover());
          return (
            <div
              key={node.id}
              data-node-id={node.id}
              data-testid={node.testID}
              role={button ? 'button' : undefined}
              tabIndex={button ? 0 : undefined}
              aria-label={node['aria-label']}
              className={cn(
                'absolute text-foreground transition-opacity',
                onNodePress && 'cursor-pointer'
              )}
              style={{
                left: padding + node.x,
                top: padding + node.y,
                width: node.width,
                height: node.height,
                opacity: node.opacity,
              }}
              onClick={onNodePress ? press : undefined}
              onKeyDown={
                button
                  ? e => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        press();
                      }
                    }
                  : undefined
              }
              onMouseEnter={onNodeHover ? () => onNodeHover(node) : undefined}
              onMouseLeave={onNodeHover ? () => onNodeHover(null) : undefined}
            >
              {renderNode(node)}
            </div>
          );
        })}
      </div>
      {controls ? (
        <div
          data-nopan=''
          className='absolute bottom-2 left-2 flex flex-col overflow-hidden rounded border border-border shadow-sm'
          style={{ cursor: 'default' }}
        >
          <button
            type='button'
            className={controlClass}
            aria-label={zoomInLabel}
            title={zoomInLabel}
            disabled={view.zoom >= maxZoom}
            onClick={() => zoomCentre(ZOOM_STEP)}
          >
            +
          </button>
          <button
            type='button'
            className={controlClass}
            aria-label={zoomOutLabel}
            title={zoomOutLabel}
            disabled={view.zoom <= minZoom}
            onClick={() => zoomCentre(1 / ZOOM_STEP)}
          >
            −
          </button>
          <button
            type='button'
            className={controlClass}
            aria-label={fitViewLabel}
            title={fitViewLabel}
            onClick={fit}
          >
            ⤢
          </button>
        </div>
      ) : null}
      {map ? (
        <div
          data-nopan=''
          data-graph-minimap=''
          role='img'
          aria-label={minimapLabel}
          className={cn(
            'absolute bottom-2 right-2 overflow-hidden rounded border border-border bg-card shadow-sm',
            minimapClassName
          )}
          style={{
            width: MINIMAP.width,
            height: MINIMAP.height,
            cursor: 'grab',
            touchAction: 'none',
          }}
          onPointerDown={e => {
            if (e.button > 0) return;
            mapDrag.current = {
              pointerId: e.pointerId,
              x: e.clientX,
              y: e.clientY,
            };
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={e => {
            const drag = mapDrag.current;
            if (!drag || drag.pointerId !== e.pointerId) return;
            const dx = e.clientX - drag.x;
            const dy = e.clientY - drag.y;
            drag.x = e.clientX;
            drag.y = e.clientY;
            // Moving the outline one way moves the drawing the other.
            setView(current => ({
              ...current,
              x: current.x - (dx / map.scale) * current.zoom,
              y: current.y - (dy / map.scale) * current.zoom,
            }));
          }}
          onPointerUp={() => {
            mapDrag.current = null;
          }}
          onPointerCancel={() => {
            mapDrag.current = null;
          }}
        >
          <svg
            aria-hidden='true'
            width={MINIMAP.width}
            height={MINIMAP.height}
            className='pointer-events-none block'
          >
            <g className='text-muted-foreground'>
              {nodes.map(node => (
                <rect
                  key={node.id}
                  data-minimap-node={node.id}
                  x={map.originX + (padding + node.x) * map.scale}
                  y={map.originY + (padding + node.y) * map.scale}
                  width={node.width * map.scale}
                  height={node.height * map.scale}
                  rx={1}
                  fill='currentColor'
                  opacity={0.5}
                />
              ))}
            </g>
            {map.visible ? (
              <rect
                data-minimap-view=''
                className='text-primary'
                x={map.visible.x}
                y={map.visible.y}
                width={map.visible.width}
                height={map.visible.height}
                fill='currentColor'
                fillOpacity={0.1}
                stroke='currentColor'
                strokeWidth={1}
              />
            ) : null}
          </svg>
        </div>
      ) : null}
    </div>
  );
};

GraphSurface.displayName = 'GraphSurface';

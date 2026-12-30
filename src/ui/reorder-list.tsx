import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '../lib/utils';
import {
  dataAttributes,
  dynamicCss,
  type DataAttributes,
  type DynamicStyle,
  type WindowPoint,
} from '../lib/element-props';

/**
 * ReorderList / ReorderItem: a list whose items can be put in another
 * order.
 *
 * The list does not reorder anything itself: it calls
 * `onReorder(fromId, toId, drop)` ("the item `fromId` was moved onto
 * `toId`", `drop.side` saying which half of the target it fell in) and the
 * owner updates its data. One interface on both platforms (the React Native
 * twins in `@sudobility/components-rn` take the same props):
 *
 * - **Web (this file):** HTML drag and drop (the browser's own, so a
 *   browser test can drag with it). An item is `draggable` and puts its
 *   `id` in the drag's data as `text/plain`; the dragged item has
 *   `data-dragging="true"` (and `draggingClassName`); the item being
 *   dragged over has `data-active="true"`, `data-drop="before" | "after"`
 *   (and `activeClassName`, `beforeClassName` / `afterClassName`); a drop
 *   calls `onReorder(draggedId, targetId, { side, fromList, toList })`. The
 *   side is the half of the target under the pointer: top / bottom with
 *   `axis='y'` (default), left / right with `axis='x'`. `onDoubleClick` is
 *   the DOM double click; `onContextMenu` replaces the browser's menu (its
 *   default is prevented, then the callback runs with the pointer's window
 *   position). `as` picks the elements (`ul` / `li`); a `div` list has
 *   `role='list'` / `'listitem'`. `moveUpLabel` / `moveDownLabel` /
 *   `hideMoveButtons` are React Native's and ignored here.
 * - **React Native:** no drag and drop; each item shows two small buttons,
 *   up and down, which call `onReorder(id, neighbourId, { side })` (`before`
 *   for up, `after` for down) unless `hideMoveButtons`. `onContextMenu` is a
 *   long press and `onDoubleClick` is ignored.
 *
 * Lists with the same `group` take each other's items (a drop across
 * lists): `drop.fromList` / `drop.toList` are the lists' `listId`s. Without
 * a `group`, a dropped id that did not come from an item of the same list
 * is ignored. A drop on the item itself is always ignored. `disabled` on
 * the list or on an item makes it neither draggable nor a drop target;
 * `draggable={false}` / `accepts={false}` turn one of the two off.
 *
 * @example
 * ```tsx
 * <ReorderList onReorder={move} aria-label="Scenes">
 *   {scenes.map(s => (
 *     <ReorderItem key={s.id} id={s.id} activeClassName="bg-muted">
 *       <Text>{s.title}</Text>
 *     </ReorderItem>
 *   ))}
 * </ReorderList>
 * ```
 */

/** Which half of the target a moved item lands in. */
export type ReorderSide = 'before' | 'after';

/** Where a moved item was dropped. */
export interface ReorderDrop {
  side: ReorderSide;
  /** The `listId` of the list the item came from. */
  fromList?: string;
  /** The `listId` of the list it was dropped in. */
  toList?: string;
}

export interface ReorderListProps {
  children?: React.ReactNode;
  /** The item `fromId` was moved onto the item `toId`. */
  onReorder: (fromId: string, toId: string, drop: ReorderDrop) => void;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /** The element rendered. React Native has one container and ignores it. */
  as?: 'div' | 'ul' | 'ol';
  /**
   * Which halves of an item a drop tells apart: top / bottom (`'y'`,
   * default) or left / right (`'x'`). React Native's buttons need none.
   */
  axis?: 'x' | 'y';
  /** Lists with the same group take each other's items. */
  group?: string;
  /** This list's name in `ReorderDrop`. */
  listId?: string;
  /**
   * Items per row. Web: the list's grid columns (give it `grid`). React
   * Native: each item is wrapped in a box of that share of the width (give
   * the list `flex-row flex-wrap`), with `columnClassName`.
   */
  columns?: number;
  /** React Native: classes of the box around each item of a `columns` list. */
  columnClassName?: string;
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
  /**
   * React Native: do not draw the move up / down buttons (the rows bring
   * their own). The web has none.
   */
  hideMoveButtons?: boolean;
}

export interface ReorderItemProps {
  /** Identifies the item in `onReorder`; unique in its list. */
  id: string;
  children?: React.ReactNode;
  className?: string;
  /** Added while another item is dragged over this one (web only). */
  activeClassName?: string;
  /** Added while this item is being dragged (web only). */
  draggingClassName?: string;
  /** Added while a drop would land before / after this item (web only). */
  beforeClassName?: string;
  afterClassName?: string;
  disabled?: boolean;
  /**
   * Can be picked up. Default true. `false`: the element says so
   * (`draggable="false"`) and no drag starts on it; it still takes a drop
   * unless `accepts` is false. React Native: shows the move buttons.
   */
  draggable?: boolean;
  /**
   * Web: mark the item with `data-active` while a dragged item is over it.
   * Default true; `false` leaves the attribute to the caller (`data-drop`
   * still names the side). A caller's own `data.active` also wins. React
   * Native ignores it.
   */
  dropMarker?: boolean;
  /** Takes a dragged item. Default true. */
  accepts?: boolean;
  /** A click (web) or a press (React Native) on the item. */
  onClick?: () => void;
  /** Web only; React Native ignores it. */
  onDoubleClick?: () => void;
  /**
   * Web: the context menu (right click), at this window point. React
   * Native: a long press, at the point of the touch.
   */
  onContextMenu?: (at: WindowPoint) => void;
  /** Web only: this item was picked up. */
  onDragStart?: () => void;
  /** Web only: a dragged item is over this one (called repeatedly). */
  onDragOver?: (side: ReorderSide) => void;
  /** Web only: the drag that started on this item ended, dropped or not. */
  onDragEnd?: () => void;
  /**
   * Scrolls the item into view when this turns true (`block: 'nearest'`).
   * React Native: ignored.
   */
  reveal?: boolean;
  /** The element rendered. React Native has one container and ignores it. */
  as?: 'div' | 'li';
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
  /** React Native only: the accessible name of the move-up button. */
  moveUpLabel?: string;
  /** React Native only: the accessible name of the move-down button. */
  moveDownLabel?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

/** The drag in progress, shared by every list on the page. */
interface ActiveDrag {
  id: string;
  group: string | undefined;
  listId: string | undefined;
  /** The list instance the item belongs to. */
  owner: object;
}
let activeDrag: ActiveDrag | null = null;
const dragListeners = new Set<() => void>();
const setActiveDrag = (next: ActiveDrag | null) => {
  activeDrag = next;
  dragListeners.forEach(listener => listener());
};

interface ReorderContextValue {
  disabled: boolean;
  axis: 'x' | 'y';
  group: string | undefined;
  listId: string | undefined;
  owner: object;
  itemAs: 'div' | 'li';
  /** The item being dragged (of this list or of one in its group). */
  drag: ActiveDrag | null;
  /** The item the drag is over, and the half. */
  over: { id: string; side: ReorderSide } | null;
  setOver: (over: { id: string; side: ReorderSide } | null) => void;
  onReorder: (fromId: string, toId: string, drop: ReorderDrop) => void;
}

const ReorderContext = createContext<ReorderContextValue | null>(null);

export const ReorderList: React.FC<ReorderListProps> = ({
  children,
  onReorder,
  disabled = false,
  className,
  'aria-label': ariaLabel,
  testID,
  as: Element = 'div',
  axis = 'y',
  group,
  listId,
  columns,
  columnClassName: _columnClassName,
  data,
  dynamicStyle,
  hideMoveButtons: _hideMoveButtons,
}) => {
  const owner = useRef({}).current;
  const [drag, setDrag] = useState<ActiveDrag | null>(null);
  const [over, setOver] = useState<ReorderContextValue['over']>(null);
  // Follows the page's drag when it is this list's or its group's.
  useEffect(() => {
    const listener = () => {
      const mine =
        activeDrag &&
        (activeDrag.owner === owner ||
          (group !== undefined && activeDrag.group === group))
          ? activeDrag
          : null;
      setDrag(mine);
      if (!mine) setOver(null);
    };
    dragListeners.add(listener);
    return () => {
      dragListeners.delete(listener);
    };
  }, [owner, group]);

  const value = useMemo<ReorderContextValue>(
    () => ({
      disabled,
      axis,
      group,
      listId,
      owner,
      itemAs: Element === 'div' ? 'div' : 'li',
      drag,
      over,
      setOver,
      onReorder,
    }),
    [disabled, axis, group, listId, owner, Element, drag, over, onReorder]
  );
  const style = {
    ...(columns
      ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }
      : {}),
    ...dynamicCss(dynamicStyle),
  };
  return (
    <ReorderContext.Provider value={value}>
      <Element
        role={Element === 'div' ? 'list' : undefined}
        aria-label={ariaLabel}
        data-testid={testID}
        {...dataAttributes(data)}
        style={Object.keys(style).length ? style : undefined}
        className={cn(
          Element === 'div' && !columns && 'flex flex-col',
          className
        )}
        onDragLeave={(e: React.DragEvent<HTMLElement>) => {
          // Left the list altogether: no item is the target any more.
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setOver(null);
          }
        }}
      >
        {children}
      </Element>
    </ReorderContext.Provider>
  );
};

ReorderList.displayName = 'ReorderList';

export const ReorderItem: React.FC<ReorderItemProps> = ({
  id,
  children,
  className,
  activeClassName,
  draggingClassName,
  beforeClassName,
  afterClassName,
  disabled = false,
  draggable = true,
  accepts = true,
  dropMarker = true,
  onClick,
  onDoubleClick,
  onContextMenu,
  onDragStart,
  onDragOver,
  onDragEnd,
  reveal = false,
  as,
  data,
  dynamicStyle,
  // React Native only: see the props' comments.
  moveUpLabel: _moveUpLabel,
  moveDownLabel: _moveDownLabel,
  testID,
}) => {
  const list = useContext(ReorderContext);
  if (!list) {
    throw new Error('ReorderItem must be rendered inside a ReorderList');
  }
  const element = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (reveal) element.current?.scrollIntoView?.({ block: 'nearest' });
  }, [reveal]);

  const inert = disabled || list.disabled;
  const dragging = list.drag?.owner === list.owner && list.drag.id === id;
  // A target for a drag of this list (or its group), on another item.
  const droppable = !inert && accepts && list.drag !== null && !dragging;
  const side = droppable && list.over?.id === id ? list.over.side : null;
  const active = side !== null;

  const sideOf = (e: React.DragEvent<HTMLElement>): ReorderSide => {
    const rect = e.currentTarget.getBoundingClientRect();
    return (
      list.axis === 'y'
        ? e.clientY < rect.top + rect.height / 2
        : e.clientX < rect.left + rect.width / 2
    )
      ? 'before'
      : 'after';
  };

  const Element = (as ?? list.itemAs) as React.ElementType;
  // The owner's own `data-active` (the current scene) wins over the drag's.
  const ownsActive = data !== undefined && 'active' in data;
  return (
    <Element
      ref={element}
      role={Element === 'div' ? 'listitem' : undefined}
      data-testid={testID}
      data-reorder-id={id}
      data-active={dropMarker && !ownsActive && active ? true : undefined}
      data-drop={side ?? undefined}
      data-dragging={dragging || undefined}
      {...dataAttributes(data)}
      draggable={!inert && draggable}
      style={dynamicCss(dynamicStyle)}
      className={cn(
        className,
        active && activeClassName,
        dragging && draggingClassName,
        side === 'before' && beforeClassName,
        side === 'after' && afterClassName
      )}
      onClick={onClick ? () => onClick() : undefined}
      onDragStart={(e: React.DragEvent<HTMLElement>) => {
        if (inert || !draggable) return;
        // A list inside an item: the inner item is the one picked up.
        e.stopPropagation();
        e.dataTransfer.setData('text/plain', id);
        e.dataTransfer.effectAllowed = 'move';
        setActiveDrag({
          id,
          group: list.group,
          listId: list.listId,
          owner: list.owner,
        });
        onDragStart?.();
      }}
      onDragEnd={() => {
        setActiveDrag(null);
        onDragEnd?.();
      }}
      onDragOver={(e: React.DragEvent<HTMLElement>) => {
        if (!droppable) return;
        // Without this the browser refuses the drop.
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const at = sideOf(e);
        if (list.over?.id !== id || list.over.side !== at) {
          list.setOver({ id, side: at });
        }
        onDragOver?.(at);
      }}
      onDragLeave={(e: React.DragEvent<HTMLElement>) => {
        // Moving onto a child of this item also fires dragleave.
        const next = e.relatedTarget as Node | null;
        if (next && e.currentTarget.contains(next)) return;
        if (list.over?.id === id) list.setOver(null);
      }}
      onDrop={(e: React.DragEvent<HTMLElement>) => {
        if (!droppable) return;
        e.preventDefault();
        e.stopPropagation();
        const from = list.drag;
        const at = sideOf(e);
        setActiveDrag(null);
        if (from === null) return;
        list.onReorder(from.id, id, {
          side: at,
          fromList: from.listId,
          toList: list.listId,
        });
      }}
      onDoubleClick={onDoubleClick ? () => onDoubleClick() : undefined}
      onContextMenu={
        onContextMenu
          ? (e: React.MouseEvent<HTMLElement>) => {
              e.preventDefault();
              onContextMenu({ x: e.clientX, y: e.clientY });
            }
          : undefined
      }
    >
      {children}
    </Element>
  );
};

ReorderItem.displayName = 'ReorderItem';

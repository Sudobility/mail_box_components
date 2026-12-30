import React from 'react';
import { cn } from '../lib/utils';
import { ui, designTokens } from '@sudobility/design';
import {
  dataAttributes,
  dynamicCss,
  elementHandle,
  pressPointOf,
  type DataAttributes,
  type DynamicStyle,
  type ElementHandle,
  type ElementKeyEvent,
  type ElementSize,
  type PressPoint,
} from '../lib/element-props';

/**
 * The roles a `Box` can announce: the ARIA roles React Native also knows
 * (its `Role`), so the same value is valid on both platforms, plus
 * `search` and `listbox`, which React Native announces as its `search`
 * accessibility role and as a `list`.
 */
export type BoxRole =
  | 'alert'
  | 'alertdialog'
  | 'application'
  | 'article'
  | 'banner'
  | 'button'
  | 'cell'
  | 'checkbox'
  | 'columnheader'
  | 'combobox'
  | 'complementary'
  | 'contentinfo'
  | 'definition'
  | 'dialog'
  | 'directory'
  | 'document'
  | 'feed'
  | 'figure'
  | 'form'
  | 'grid'
  | 'group'
  | 'heading'
  | 'img'
  | 'link'
  | 'list'
  | 'listbox'
  | 'listitem'
  | 'log'
  | 'main'
  | 'marquee'
  | 'math'
  | 'menu'
  | 'menubar'
  | 'menuitem'
  | 'meter'
  | 'navigation'
  | 'none'
  | 'note'
  | 'option'
  | 'presentation'
  | 'progressbar'
  | 'radio'
  | 'radiogroup'
  | 'region'
  | 'row'
  | 'rowgroup'
  | 'rowheader'
  | 'scrollbar'
  | 'search'
  | 'searchbox'
  | 'separator'
  | 'slider'
  | 'spinbutton'
  | 'status'
  | 'summary'
  | 'switch'
  | 'tab'
  | 'table'
  | 'tablist'
  | 'tabpanel'
  | 'term'
  | 'timer'
  | 'toolbar'
  | 'tooltip'
  | 'tree'
  | 'treegrid'
  | 'treeitem';

export interface BoxProps {
  /** Box content */
  children: React.ReactNode;
  /**
   * HTML element to render. React Native has one container (a `View`) and
   * ignores it; say what the box is with `role` there.
   */
  as?:
    | 'div'
    | 'section'
    | 'article'
    | 'aside'
    | 'main'
    | 'header'
    | 'footer'
    | 'nav'
    | 'ul'
    | 'ol'
    | 'li'
    | 'form'
    | 'fieldset'
    | 'legend'
    | 'label'
    | 'span'
    | 'p'
    | 'h1'
    | 'h2'
    | 'h3'
    | 'h4'
    | 'h5'
    | 'h6'
    | 'dl'
    | 'dt'
    | 'dd'
    | 'figure'
    | 'figcaption'
    | 'del'
    | 'ins'
    | 'strong'
    | 'em'
    | 'code'
    | 'pre'
    | 'small';
  /** The role announced (`group`, `region`, `list`, …). */
  role?: BoxRole;
  /** The accessible name of a box with a role. */
  'aria-label'?: string;
  /**
   * Called on a click anywhere in the box. A plain container gets no
   * keyboard focus: use `Pressable` for something a user operates.
   */
  onClick?: React.MouseEventHandler<HTMLElement>;
  id?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /** The browser's own tooltip. React Native ignores it. */
  title?: string;
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
  /** Text direction of the content (`dir`; React Native: layout direction). */
  dir?: 'ltr' | 'rtl';
  /**
   * Covers the window (`position: fixed; inset: 0`), for an overlay. React
   * Native: fills its parent absolutely.
   */
  fixed?: boolean;
  /**
   * With `as='form'`: called on submit (Enter in a field, a submit button),
   * after the browser's own navigation is prevented. React Native has no
   * forms and never calls it: submit from the button's `onClick` and the
   * field's `onKeyDown` there.
   */
  onSubmit?: () => void;
  /** Key presses reaching the box (from a focused child). */
  onKeyDown?: (event: ElementKeyEvent) => void;
  /**
   * Called with the box's size when it is laid out and whenever it changes
   * (a `ResizeObserver`; React Native: `onLayout`).
   */
  onResize?: (size: ElementSize) => void;
  /**
   * A handle on the box: focus on demand, scroll into view, its window box,
   * and the ref `useOutsidePress` takes. Any React ref (`useRef`, a
   * callback).
   */
  handle?: React.Ref<ElementHandle>;
  /**
   * Lets the box take keyboard focus (0: in tab order; -1: by `handle.focus()`
   * only), so `onKeyDown` gets the keys typed while it has it. React Native:
   * focusable on macOS and Windows; iOS and Android have no such focus.
   */
  tabIndex?: number;
  /**
   * A press anywhere in the box, as a point in the box's own coordinates
   * with its size, and whether the press was on the box itself rather than
   * on something inside (`point.self`). Runs with `onClick` (after it).
   */
  onPressAt?: (point: PressPoint) => void;
  /**
   * A pointer over the box or not. React Native: macOS and Windows only.
   */
  onHoverChange?: (hovered: boolean) => void;
  'aria-hidden'?: boolean;
  'aria-live'?: 'polite' | 'assertive' | 'off';
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-expanded'?: boolean;
  'aria-selected'?: boolean;
  'aria-checked'?: boolean | 'mixed';
  'aria-busy'?: boolean;
  'aria-disabled'?: boolean;
  'aria-modal'?: boolean;
  /** Web only: the current item of a set (`'page'`, `'step'`, `true`). */
  'aria-current'?: boolean | 'page' | 'step' | 'location' | 'date' | 'time';
  /** Web only: a heading's level, with `role='heading'`. */
  'aria-level'?: number;
  /** Web only: the id of what this element controls. */
  'aria-controls'?: string;
  /** With a range role (`progressbar`, `meter`, `slider`): its value. */
  'aria-valuenow'?: number;
  'aria-valuemin'?: number;
  'aria-valuemax'?: number;
  'aria-valuetext'?: string;
  /** Padding */
  p?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  /** Padding X-axis */
  px?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  /** Padding Y-axis */
  py?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  /** Margin */
  m?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'auto';
  /** Margin X-axis */
  mx?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'auto';
  /** Margin Y-axis */
  my?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'auto';
  /** Background color */
  bg?:
    | 'transparent'
    | 'white'
    | 'gray'
    | 'primary'
    | 'success'
    | 'warning'
    | 'danger';
  /** Border */
  border?: boolean;
  /** Border radius */
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  /** Shadow */
  shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  /** Width */
  w?: 'auto' | 'full' | 'screen' | 'min' | 'max';
  /** Height */
  h?: 'auto' | 'full' | 'screen' | 'min' | 'max';
  /** Additional className */
  className?: string;
}

/**
 * Box Component
 *
 * Fundamental layout primitive with spacing, sizing, and styling props.
 * Acts as a building block for creating layouts and containers.
 *
 * @example
 * ```tsx
 * <Box p="md" bg="white" rounded="lg" shadow="md">
 *   <h2>Card Content</h2>
 * </Box>
 * ```
 *
 * @example
 * ```tsx
 * <Box as="section" py="xl" px="md">
 *   <Text>Section content</Text>
 * </Box>
 * ```
 */
export const Box: React.FC<BoxProps> = ({
  children,
  as: Component = 'div',
  p,
  px,
  py,
  m,
  mx,
  my,
  bg,
  border = false,
  rounded,
  shadow,
  w,
  h,
  className,
  role,
  'aria-label': ariaLabel,
  onClick,
  id,
  testID,
  title,
  data,
  dynamicStyle,
  dir,
  fixed = false,
  onSubmit,
  onKeyDown,
  onResize,
  handle,
  tabIndex,
  onPressAt,
  onHoverChange,
  'aria-hidden': ariaHidden,
  'aria-live': ariaLive,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  'aria-expanded': ariaExpanded,
  'aria-selected': ariaSelected,
  'aria-checked': ariaChecked,
  'aria-busy': ariaBusy,
  'aria-disabled': ariaDisabled,
  'aria-modal': ariaModal,
  'aria-current': ariaCurrent,
  'aria-level': ariaLevel,
  'aria-controls': ariaControls,
  'aria-valuenow': ariaValueNow,
  'aria-valuemin': ariaValueMin,
  'aria-valuemax': ariaValueMax,
  'aria-valuetext': ariaValueText,
}) => {
  // Reports the size: once when laid out, then on every change.
  const element = React.useRef<HTMLElement | null>(null);
  const resize = React.useRef(onResize);
  resize.current = onResize;
  const observes = onResize !== undefined;
  React.useImperativeHandle(
    handle,
    () => elementHandle(() => element.current),
    []
  );
  React.useEffect(() => {
    const node = element.current;
    if (!observes || !node) return undefined;
    const report = () => {
      const rect = node.getBoundingClientRect();
      resize.current?.({ width: rect.width, height: rect.height });
    };
    report();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(report);
    observer.observe(node);
    return () => observer.disconnect();
  }, [observes]);

  // Spacing configurations
  const spacingClasses = {
    none: '0',
    xs: '1',
    sm: '2',
    md: '4',
    lg: '6',
    xl: '8',
    '2xl': '12',
    auto: 'auto',
  };

  // Background configurations - aligned with design system ui.background and colors.component
  const bgClasses = bg
    ? {
        transparent: 'bg-transparent',
        white: ui.background.surface,
        gray: ui.background.muted,
        primary: 'bg-primary/10',
        success: 'bg-success/10',
        warning: 'bg-warning/10',
        danger: 'bg-destructive/10',
      }[bg]
    : '';

  // Border radius configurations - using design system tokens
  const roundedClasses = rounded
    ? {
        none: designTokens.radius.none,
        sm: designTokens.radius.sm,
        md: designTokens.radius.md,
        lg: designTokens.radius.lg,
        xl: designTokens.radius.xl,
        full: designTokens.radius.full,
      }[rounded]
    : '';

  // Shadow configurations - using design system tokens
  const shadowClasses = shadow
    ? {
        none: designTokens.shadow.none,
        sm: designTokens.shadow.sm,
        md: designTokens.shadow.md,
        lg: designTokens.shadow.lg,
        xl: designTokens.shadow.xl,
      }[shadow]
    : '';

  // Width configurations
  const wClasses = w
    ? {
        auto: 'w-auto',
        full: 'w-full',
        screen: 'w-screen',
        min: 'w-min',
        max: 'w-max',
      }[w]
    : '';

  // Height configurations
  const hClasses = h
    ? {
        auto: 'h-auto',
        full: 'h-full',
        screen: 'h-screen',
        min: 'h-min',
        max: 'h-max',
      }[h]
    : '';

  // Build padding classes
  const paddingClasses: string[] = [];
  if (p) paddingClasses.push('p-' + spacingClasses[p]);
  if (px) paddingClasses.push('px-' + spacingClasses[px]);
  if (py) paddingClasses.push('py-' + spacingClasses[py]);

  // Build margin classes
  const marginClasses: string[] = [];
  if (m) marginClasses.push('m-' + spacingClasses[m]);
  if (mx) marginClasses.push('mx-' + spacingClasses[mx]);
  if (my) marginClasses.push('my-' + spacingClasses[my]);

  // Typed loosely: the element is chosen at run time, and each takes these.
  const Element = Component as React.ElementType;
  return (
    <Element
      ref={element}
      tabIndex={tabIndex}
      onMouseEnter={onHoverChange ? () => onHoverChange(true) : undefined}
      onMouseLeave={onHoverChange ? () => onHoverChange(false) : undefined}
      id={id}
      role={role}
      title={title}
      dir={dir}
      aria-label={ariaLabel}
      aria-hidden={ariaHidden}
      aria-live={ariaLive}
      aria-labelledby={ariaLabelledby}
      aria-describedby={ariaDescribedby}
      aria-expanded={ariaExpanded}
      aria-selected={ariaSelected}
      aria-checked={ariaChecked}
      aria-busy={ariaBusy}
      aria-disabled={ariaDisabled}
      aria-modal={ariaModal}
      aria-current={ariaCurrent}
      aria-level={ariaLevel}
      aria-controls={ariaControls}
      aria-valuenow={ariaValueNow}
      aria-valuemin={ariaValueMin}
      aria-valuemax={ariaValueMax}
      aria-valuetext={ariaValueText}
      data-testid={testID}
      {...dataAttributes(data)}
      style={dynamicCss(dynamicStyle)}
      onClick={
        onPressAt
          ? (event: React.MouseEvent<HTMLElement>) => {
              onClick?.(event);
              onPressAt(pressPointOf(event));
            }
          : onClick
      }
      onKeyDown={onKeyDown}
      onSubmit={
        onSubmit
          ? (event: React.FormEvent) => {
              event.preventDefault();
              onSubmit();
            }
          : undefined
      }
      className={cn(
        fixed && 'fixed inset-0',
        ...paddingClasses,
        ...marginClasses,
        bgClasses,
        border && `border ${ui.border.default}`,
        roundedClasses,
        shadowClasses,
        wClasses,
        hClasses,
        className
      )}
    >
      {children}
    </Element>
  );
};

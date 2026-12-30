import React from 'react';
import { textVariants, designTokens } from '@sudobility/design';
import { cn } from '../lib/utils';
import {
  dataAttributes,
  dynamicCss,
  type DataAttributes,
  type DynamicStyle,
} from '../lib/element-props';

/**
 * Palette text colours (`text-gray-700`, `dark:text-gray-300`) the design
 * system's body variants carry when no theme is configured. They are dropped
 * so the colour is always the semantic one below: a `dark:` palette class
 * would otherwise outlive the override (tailwind-merge keeps it) and the text
 * would not follow the app theme.
 */
const PALETTE_TEXT =
  /^(?:dark:)?text-(?:white|black|(?:slate|gray|zinc|neutral|stone)-\d{2,3})$/;
const withoutPaletteText = (classes: string) =>
  classes
    .split(/\s+/)
    .filter(c => c && !PALETTE_TEXT.test(c))
    .join(' ');

/** A bare text's size, when it states one: the size class alone. */
const BARE_SIZE: Record<string, string> = {
  xs: 'text-xs',
  sm: 'text-sm',
  base: 'text-base',
  lg: 'text-lg',
  xl: 'text-xl',
  '2xl': 'text-2xl',
  '3xl': 'text-3xl',
  '4xl': 'text-4xl',
};

export interface TextProps {
  /** Text content */
  children: React.ReactNode;
  /** HTML element to render */
  as?:
    | 'p'
    | 'span'
    | 'div'
    | 'label'
    | 'strong'
    | 'em'
    | 'small'
    | 'h1'
    | 'h2'
    | 'h3'
    | 'h4'
    | 'h5'
    | 'h6'
    | 'del'
    | 'ins'
    | 'dt'
    | 'dd'
    | 'li'
    | 'legend'
    | 'figcaption';
  /** Size variant */
  size?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
  /** Weight variant */
  weight?: 'light' | 'normal' | 'medium' | 'semibold' | 'bold';
  /** Color variant */
  color?: 'default' | 'muted' | 'primary' | 'success' | 'warning' | 'danger';
  /** Text alignment */
  align?: 'left' | 'center' | 'right' | 'justify';
  /** Text transform */
  transform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  /** Truncate text */
  truncate?: boolean;
  /** Line clamp (number of lines) */
  lineClamp?: number;
  /**
   * Cuts the text off after this many lines with an ellipsis: React
   * Native's name for `lineClamp` (1 is a single truncated line).
   */
  numberOfLines?: number;
  /**
   * Whether the reader can select the text (`user-select`). Unset: the
   * browser's default (selectable); React Native's default is not.
   */
  selectable?: boolean;
  /** The role announced, for text that is a live region or a heading. */
  role?: TextRole;
  /** Announces changes to the text to assistive technology. */
  'aria-live'?: 'off' | 'polite' | 'assertive';
  /**
   * The name assistive technology reads instead of the visible text (a
   * loading placeholder's "..." announced as "Loading balance").
   */
  'aria-label'?: string;
  /** Additional className */
  className?: string;
  id?: string;
  /** With `as='label'`: the id of the field it names. */
  htmlFor?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /** The browser's own tooltip. React Native ignores it. */
  title?: string;
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
  /** Text direction (`dir`; React Native: writing direction). */
  dir?: 'ltr' | 'rtl';
  'aria-hidden'?: boolean;
  /**
   * Makes the text a link in the line it sits in: an `<a href>` here (`as`
   * is ignored), opened by the system on React Native. `onClick` runs first
   * and its `e.preventDefault()` cancels the navigation.
   */
  href?: string;
  /** With `href`: where the link opens (`'_blank'`: a new tab). Web only. */
  target?: '_blank' | '_self' | '_parent' | '_top';
  /**
   * Makes the text pressable where it sits (an inline link or action inside
   * a paragraph). Without `href` it is announced as a link, takes keyboard
   * focus and answers Enter.
   */
  onClick?: React.MouseEventHandler<HTMLElement>;
  /**
   * What a text with `onClick` (and no `href`) is to assistive technology
   * and the keyboard. `'link'` (default): announced as a link, a tab stop,
   * Enter presses it. `'none'`: a plain text that happens to take a press
   * (a heading pressed to edit it): no role, no tab stop, no key.
   */
  pressRole?: 'link' | 'none';
  /**
   * No look of its own: no size, weight, colour or font classes, so the
   * text takes its parent's (CSS inheritance; a React Native text inside
   * another text) and `className` / `dynamicStyle` are its whole look.
   * `size`, `weight` and `color` are then ignored unless stated.
   */
  bare?: boolean;
}

/** The roles a `Text` can take, on both platforms. */
export type TextRole =
  | 'alert'
  | 'status'
  | 'heading'
  | 'log'
  | 'note'
  | 'timer'
  | 'none'
  | 'presentation';

/**
 * Text Component
 *
 * Versatile text component with semantic HTML elements and consistent styling.
 * Supports various sizes, weights, colors, and formatting options.
 *
 * @example
 * ```tsx
 * <Text size="lg" weight="semibold">
 *   Large semibold text
 * </Text>
 * ```
 *
 * @example
 * ```tsx
 * <Text as="label" color="muted" size="sm">
 *   Form label
 * </Text>
 * ```
 */
export const Text: React.FC<TextProps> = ({
  children,
  as: Component = 'p',
  size: sizeProp,
  weight: weightProp,
  color: colorProp,
  align,
  transform = 'none',
  truncate = false,
  lineClamp,
  numberOfLines,
  selectable,
  role,
  'aria-live': ariaLive,
  'aria-label': ariaLabel,
  className,
  id,
  htmlFor,
  testID,
  title,
  data,
  dynamicStyle,
  dir,
  'aria-hidden': ariaHidden,
  href,
  target,
  onClick,
  pressRole = 'link',
  bare = false,
}) => {
  const size = sizeProp ?? 'base';
  const weight = weightProp ?? 'normal';
  const color = colorProp ?? 'default';
  // Map size prop to design system body variant.
  // Sizes that have direct body variants use them; larger sizes (2xl+) use
  // heading variants to get the correct text-size class.
  const bodyVariantMap: Record<string, () => string> = {
    xs: textVariants.body.xs,
    sm: textVariants.body.sm,
    base: textVariants.body.md,
    lg: textVariants.body.lg,
    xl: textVariants.body.xl,
    '2xl': textVariants.heading.h3, // text-2xl
    '3xl': textVariants.heading.h2, // text-3xl
    '4xl': textVariants.heading.h1, // text-4xl
  };

  // Get base classes from the design system (includes font-family, size,
  // weight, leading, tracking, and default color)
  const baseClasses = withoutPaletteText(bodyVariantMap[size]());

  // Weight overrides from design tokens
  const weightClasses: Record<string, string> = {
    light: designTokens.typography.weight.light,
    normal: designTokens.typography.weight.normal,
    medium: designTokens.typography.weight.medium,
    semibold: designTokens.typography.weight.semibold,
    bold: designTokens.typography.weight.bold,
  };

  // Colour: semantic tokens only (the body variant's own colour is removed
  // above), light and dark both from the theme.
  const colorOverrides: Record<string, string> = {
    default: 'text-foreground',
    muted: 'text-muted-foreground',
    primary: 'text-primary',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-destructive',
  };

  // Alignment from design tokens
  const alignClasses = align ? designTokens.typography.align[align] : '';

  // Transform from design tokens
  const transformClasses =
    transform !== 'none' ? designTokens.typography.transform[transform] : '';

  // Line clamp style: `numberOfLines` is React Native's name for it. One
  // line is a plain truncation (nowrap + ellipsis); more use line-clamp.
  // Inline styles, not arbitrary classes, so they need no Tailwind scan.
  const clamp = numberOfLines ?? lineClamp;
  const style: React.CSSProperties = {};
  if (clamp === 1 && lineClamp === undefined) {
    Object.assign(style, {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    });
  } else if (clamp) {
    Object.assign(style, {
      display: '-webkit-box',
      WebkitLineClamp: clamp,
      WebkitBoxOrient: 'vertical',
      overflow: 'hidden',
    });
  }
  if (selectable !== undefined) {
    style.userSelect = selectable ? 'text' : 'none';
    style.WebkitUserSelect = style.userSelect;
  }

  const dynamic = dynamicCss(dynamicStyle);
  const merged = dynamic ? { ...style, ...dynamic } : style;
  // An inline link: a real anchor with `href`, else a focusable link role.
  const pressable = onClick !== undefined && href === undefined;
  const linkLike = pressable && pressRole === 'link';
  const Element = (href !== undefined ? 'a' : Component) as React.ElementType;
  return (
    <Element
      id={id}
      htmlFor={
        Component === 'label' && href === undefined ? htmlFor : undefined
      }
      title={title}
      dir={dir}
      href={href}
      target={href !== undefined ? target : undefined}
      rel={
        href !== undefined && target === '_blank'
          ? 'noopener noreferrer'
          : undefined
      }
      tabIndex={linkLike ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        linkLike
          ? (event: React.KeyboardEvent<HTMLElement>) => {
              if (event.key === 'Enter') event.currentTarget.click();
            }
          : undefined
      }
      aria-hidden={ariaHidden}
      data-testid={testID}
      {...dataAttributes(data)}
      className={cn(
        bare ? (sizeProp ? BARE_SIZE[sizeProp] : '') : baseClasses,
        (linkLike || href !== undefined) && 'cursor-pointer',
        (!bare || weightProp) && weightClasses[weight],
        (!bare || colorProp) && colorOverrides[color],
        alignClasses,
        transformClasses,
        truncate && 'truncate',
        lineClamp && 'overflow-hidden',
        className
      )}
      style={Object.keys(merged).length ? merged : undefined}
      role={role ?? (linkLike ? 'link' : undefined)}
      aria-live={ariaLive}
      aria-label={ariaLabel}
    >
      {children}
    </Element>
  );
};

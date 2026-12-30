import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/utils';
import { variants as v } from '@sudobility/design';
import {
  dataAttributes,
  elementHandle,
  type DataAttributes,
  type ElementHandle,
} from '../lib/element-props';

/*
  The design system's gradient and web3 `connect` buttons are a fixed
  blue-to-purple (and gray, and green-to-emerald) whatever the theme. These
  restate them in the theme's colours; merged after the design classes, they
  replace each colour class and keep the rest (shape, shadow, transition).
*/
const THEMED_GRADIENTS: Record<string, string> = {
  primary:
    'bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground focus-visible:ring-ring',
  secondary:
    'bg-gradient-to-r from-secondary to-muted hover:from-secondary/80 hover:to-muted/80 text-secondary-foreground focus-visible:ring-ring',
  success:
    'bg-gradient-to-r from-success to-success/80 hover:from-success/90 hover:to-success/70 text-success-foreground focus-visible:ring-ring',
};

/*
  The link variant, in the theme's tokens only. The design system's own
  falls back to palette classes without an active theme
  (`text-blue-600 dark:text-blue-400 focus-visible:ring-blue-500`), which a
  `className` colour could not fully take back (the `dark:` one stayed).
*/
const LINK_CLASSES =
  'bg-transparent text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline inline-flex items-center justify-center rounded-md px-0 py-0 text-sm font-medium transition-colors duration-200';

// `ring-offset-background`: the design system's focus ring is offset with no
// offset colour, which Tailwind fills with white — a halo in dark mode.
const buttonVariants = cva(
  'min-h-[44px] touch-manipulation ring-offset-background',
  {
    variants: {
      variant: {
        // Clean variant definitions - let the variant system handle the classes
        default: '',
        primary: '',
        secondary: '',
        outline: '',
        ghost: '',
        destructive: '',
        'destructive-outline': '',
        success: '',
        link: '',
        gradient: '',
        'gradient-secondary': '',
        'gradient-success': '',

        // Web3 specific variants
        wallet: '',
        connect: '',
        disconnect: '',
      },
      size: {
        default: '', // Size handled by design system tokens
        sm: 'h-8', // Override height for small
        lg: 'h-12', // Override height for large
        icon: 'h-10 w-10 p-0',
      },
      animation: {
        none: 'transition-colors duration-200',
        hover: 'transition-all duration-200 hover:scale-105',
        lift: 'transition-all duration-200 hover:scale-105',
        scale: 'transition-transform duration-200 hover:scale-95',
        glow: 'transition-all duration-200 hover:shadow-lg',
        shimmer: 'transition-all duration-200',
        tap: 'transition-transform duration-100 active:scale-95',
        connect: 'transition-all duration-200 hover:scale-105',
        transaction: 'transition-all duration-200 animate-pulse',
        disconnect: 'transition-all duration-200 hover:opacity-80',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
      animation: 'hover',
    },
  }
);

/** Tracking event data emitted on button interactions. */
export interface ButtonTrackingData {
  /** Action performed */
  action: 'click';
  /** Optional custom label for tracking */
  trackingLabel?: string;
  /** Optional component context */
  componentName?: string;
}

/**
 * Props for the Button component.
 *
 * Extends native button HTML attributes with CVA variant props,
 * the Radix `asChild` polymorphic pattern, and optional analytics tracking.
 */
export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** When true, renders the child element instead of a `<button>` using Radix Slot */
  asChild?: boolean;
  /** Optional callback for tracking button clicks */
  onTrack?: (data: ButtonTrackingData) => void;
  /** Custom label for tracking */
  trackingLabel?: string;
  /** Component name for tracking context */
  componentName?: string;
  /**
   * Makes the button a link: renders an `<a href>` with the button's look,
   * so it can be opened in a new tab or have its address copied. The React
   * Native `Button` opens the URL on press. Ignored with `asChild`.
   */
  href?: string;
  /**
   * With `href`: save the target instead of showing it (`<a download>`); a
   * string is the file name to save it under. React Native opens the URL
   * (the system decides what to do with it) and ignores the name.
   */
  download?: boolean | string;
  /**
   * A handle on the button: focus on demand, its window box, and the ref an
   * `ActionMenu anchor` or `useOutsidePress` takes. Any React ref.
   */
  handle?: React.Ref<ElementHandle>;
  /**
   * Whether what this button controls is expanded. Declared (not only
   * inherited) as React's `Booleanish` written out, so @sudobility/ui's
   * contract generator compares it with the React Native Button's.
   */
  'aria-expanded'?: boolean | 'true' | 'false';
  /**
   * Work in progress: draws a spinner before the label, disables the button
   * and reports `aria-busy`, as the React Native `Button` does.
   */
  loading?: boolean;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /**
   * Leaves keyboard focus where it is when pressed with a pointer (the mouse
   * down's default is prevented), so a toolbar button does not take the
   * caret out of an editor. React Native presses never move focus.
   */
  keepFocus?: boolean;
  /** That it opens a popup, and which kind. React Native ignores it. */
  'aria-haspopup'?: boolean | 'menu' | 'listbox' | 'dialog';
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
}

/**
 * Button component with design system integration, variant support,
 * animation presets, and optional click tracking.
 *
 * Supports the Radix `asChild` pattern for polymorphic rendering.
 * Styling is composed from CVA variants, the design system, and user overrides.
 *
 * @example
 * ```tsx
 * <Button variant="primary" size="lg" animation="lift">
 *   Get Started
 * </Button>
 * ```
 */
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      animation,
      asChild = false,
      onTrack,
      trackingLabel,
      componentName,
      onClick,
      children,
      href,
      download,
      handle,
      loading = false,
      testID,
      keepFocus = false,
      data,
      onMouseDown,
      disabled: disabledProp,
      ...rest
    },
    forwardedRef
  ) => {
    const element = React.useRef<HTMLButtonElement | null>(null);
    const ref = React.useCallback(
      (node: HTMLButtonElement | null) => {
        element.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef]
    );
    React.useImperativeHandle(
      handle,
      () => elementHandle(() => element.current),
      []
    );
    const Comp = asChild ? Slot : 'button';
    // A loading button cannot be pressed again, on either platform.
    const props = {
      ...rest,
      ...(disabledProp || loading ? { disabled: true } : {}),
      ...(loading ? { 'aria-busy': true } : {}),
      ...(testID !== undefined ? { 'data-testid': testID } : {}),
      ...dataAttributes(data),
      ...(keepFocus || onMouseDown
        ? {
            onMouseDown: (event: React.MouseEvent<HTMLButtonElement>) => {
              if (keepFocus) event.preventDefault();
              onMouseDown?.(event);
            },
          }
        : {}),
    };
    // Drawn in the label's colour (`border-current`), whatever the variant.
    const spinner = loading ? (
      <span
        aria-hidden='true'
        data-slot='button-spinner'
        className='mr-2 inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent align-[-0.125em]'
      />
    ) : null;

    // ✨ SIMPLE: Get variant classes using the new system
    const variantName = variant || 'default';
    const sizeName =
      size && size !== 'default' && size !== 'icon' ? size : undefined;

    // Map size abbreviations to full names for design system
    const mapSizeToVariantKey = (size: string | undefined): string => {
      if (!size) return 'default';
      const sizeMap: Record<string, string> = {
        sm: 'small',
        lg: 'large',
        default: 'default',
      };
      return sizeMap[size] || size;
    };

    /*
      Resolve the variant to the design system's own classes. Every variant
      falls back to ITS OWN default before primary's: the design system has no
      `destructive.large` or `ghost.large`, and falling straight through to
      primary drew a destructive or ghost button as a primary one at size lg.
      `destructive-outline` lives at `destructive.outline` (a hyphenated key
      never matched, so it rendered as primary), and `success` has no design
      entry at all, so it is primary's shape in the theme's success colours.
    */
    const getButtonClass = (): string => {
      const button = v.button as unknown as Record<
        string,
        Record<string, (() => string) | undefined> | undefined
      >;
      const sizeType = mapSizeToVariantKey(sizeName);
      const fromGroup = (group: string, key: string = sizeType) =>
        button[group]?.[key]?.() ?? button[group]?.default?.();

      if (variantName.startsWith('gradient')) {
        const gradientType = variantName
          .replace('gradient-', '')
          .replace('gradient', 'primary');
        return cn(
          fromGroup('gradient', gradientType) ?? v.button.primary.default(),
          THEMED_GRADIENTS[gradientType] ?? THEMED_GRADIENTS.primary
        );
      }
      if (['wallet', 'connect', 'disconnect'].includes(variantName)) {
        const web3 =
          fromGroup('web3', variantName) ?? v.button.primary.default();
        return variantName === 'connect'
          ? cn(web3, THEMED_GRADIENTS.primary)
          : web3;
      }
      if (variantName === 'destructive-outline') {
        return (
          fromGroup('destructive', 'outline') ?? v.button.primary.default()
        );
      }
      if (variantName === 'success') {
        return cn(
          fromGroup('primary'),
          'bg-success text-success-foreground hover:bg-success/90 active:bg-success/80'
        );
      }
      if (variantName === 'link') return LINK_CLASSES;
      const group = variantName === 'default' ? 'primary' : variantName;
      return fromGroup(group) ?? v.button.primary.default();
    };
    const designSystemClass = getButtonClass();

    // Handle click with optional tracking
    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      // Call tracking callback if provided
      if (onTrack) {
        onTrack({
          action: 'click',
          trackingLabel,
          componentName,
        });
      }

      // Call original onClick handler
      onClick?.(event);
    };

    const classes = cn(
      buttonVariants({ size, animation }), // Base styles and layout
      designSystemClass, // Design system variant styles
      className // Custom overrides
    );

    if (href !== undefined && !asChild) {
      // A disabled link has no href (so it cannot be followed) and says so.
      const {
        disabled,
        type: _type,
        ...anchorProps
      } = props as React.ButtonHTMLAttributes<HTMLButtonElement>;
      return (
        <a
          className={cn(classes, disabled && 'pointer-events-none opacity-50')}
          ref={ref as unknown as React.Ref<HTMLAnchorElement>}
          href={disabled ? undefined : href}
          download={
            typeof download === 'string' ? download : download ? '' : undefined
          }
          aria-disabled={disabled || undefined}
          onClick={
            handleClick as unknown as React.MouseEventHandler<HTMLAnchorElement>
          }
          {...(anchorProps as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {spinner}
          {children}
        </a>
      );
    }

    return (
      <Comp className={classes} ref={ref} onClick={handleClick} {...props}>
        {/* A Slot takes exactly one child: no spinner with \`asChild\`. */}
        {asChild ? null : spinner}
        {children}
      </Comp>
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };

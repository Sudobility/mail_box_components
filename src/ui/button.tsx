import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/utils';
import { variants as v } from '@sudobility/design';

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
  /** With `href`: save the target instead of showing it (`<a download>`). */
  download?: boolean;
  /**
   * Whether what this button controls is expanded. Declared (not only
   * inherited) as React's `Booleanish` written out, so @sudobility/ui's
   * contract generator compares it with the React Native Button's.
   */
  'aria-expanded'?: boolean | 'true' | 'false';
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
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : 'button';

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
      const { disabled, type: _type, ...anchorProps } = props;
      return (
        <a
          className={cn(classes, disabled && 'pointer-events-none opacity-50')}
          ref={ref as unknown as React.Ref<HTMLAnchorElement>}
          href={disabled ? undefined : href}
          download={download ? '' : undefined}
          aria-disabled={disabled || undefined}
          onClick={
            handleClick as unknown as React.MouseEventHandler<HTMLAnchorElement>
          }
          {...(anchorProps as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {children}
        </a>
      );
    }

    return (
      <Comp className={classes} ref={ref} onClick={handleClick} {...props}>
        {children}
      </Comp>
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };

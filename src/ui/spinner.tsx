import React from 'react';
import { cn } from '../lib/utils';
import { variants } from '@sudobility/design';

export interface SpinnerProps {
  size?: 'small' | 'default' | 'large' | 'extraLarge';
  /** `white`: on a primary surface, so it is that surface's foreground. */
  variant?: 'default' | 'white' | 'success' | 'warning' | 'error';
  className?: string;
  /** The accessible name announced for the spinner. Default `'Loading'`. */
  ariaLabel?: string;
  loadingText?: string;
  /**
   * `'ink'`: the ring is drawn in the text colour around it (`currentColor`;
   * React Native: `color`), not in a variant's. For a spinner that takes a
   * glyph's place in a button.
   */
  tone?: 'variant' | 'ink';
  /** With `tone='ink'` on React Native: the ink, as a colour value. */
  color?: string;
  /** The ring's box, in CSS pixels / points, instead of `size`'s. */
  pixelSize?: number;
  /** Not announced (the control around it says it is busy). */
  'aria-hidden'?: boolean;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'default',
  variant = 'default',
  className,
  ariaLabel = 'Loading',
  loadingText = 'Loading...',
  tone = 'variant',
  color: _color,
  pixelSize,
  'aria-hidden': ariaHidden,
  testID,
}) => {
  const getSizeClass = () => {
    const sizeMap = {
      small: variants.loading.spinner.small(),
      default: variants.loading.spinner.default(),
      large: variants.loading.spinner.large(),
      extraLarge: 'w-16 h-16 border-4',
    };
    return sizeMap[size];
  };

  const getVariantClass = () => {
    const variantMap = {
      default: 'border-muted border-t-primary',
      white: 'border-primary-foreground/30 border-t-primary-foreground',
      success: 'border-muted border-t-success',
      warning: 'border-muted border-t-warning',
      error: 'border-muted border-t-destructive',
    };
    return variantMap[variant];
  };

  // The design system's spinner classes state a ring colour for light and
  // for dark (`border-gray-200 dark:border-gray-700 …`). An ink ring takes
  // none of them: `currentColor` in both schemes.
  const withoutRingColour = (classes: string) =>
    classes
      .split(/\s+/)
      .filter(
        name =>
          !/^(dark:)?border-(t-|r-|b-|l-)?[a-z]+(-\d+)?(\/\d+)?$/.test(name)
      )
      .join(' ');

  return (
    <div
      className={
        tone === 'ink'
          ? cn(
              withoutRingColour(variants.loading.spinner.default()),
              withoutRingColour(getSizeClass()),
              'border-current border-t-transparent',
              className
            )
          : cn(
              variants.loading.spinner.default(),
              getSizeClass(),
              getVariantClass(),
              className
            )
      }
      style={
        pixelSize !== undefined
          ? { width: pixelSize, height: pixelSize }
          : undefined
      }
      data-testid={testID}
      role={ariaHidden ? undefined : 'status'}
      aria-label={ariaHidden ? undefined : ariaLabel}
      aria-hidden={ariaHidden || undefined}
    >
      {ariaHidden ? null : <span className='sr-only'>{loadingText}</span>}
    </div>
  );
};

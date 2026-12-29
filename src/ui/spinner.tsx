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
}

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'default',
  variant = 'default',
  className,
  ariaLabel = 'Loading',
  loadingText = 'Loading...',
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

  return (
    <div
      className={cn(
        variants.loading.spinner.default(),
        getSizeClass(),
        getVariantClass(),
        className
      )}
      role='status'
      aria-label={ariaLabel}
    >
      <span className='sr-only'>{loadingText}</span>
    </div>
  );
};

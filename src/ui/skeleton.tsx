import React from 'react';
import { SkeletonLoader } from './skeleton-loader';

export interface SkeletonProps {
  /** Shape/type of skeleton */
  variant?: 'text' | 'circle' | 'rectangle' | 'avatar' | 'button';
  /** Width of the skeleton: pixels, or a CSS length such as `'100%'` */
  width?: number | string;
  /** Height of the skeleton: pixels, or a CSS length */
  height?: number | string;
  /** Number of skeleton elements to render */
  count?: number;
  /** Number of lines (for text variant) */
  lines?: number;
  /** Enable/disable animation */
  animate?: boolean;
  /** Gap between lines */
  gap?: 'sm' | 'md' | 'lg';
  /** Additional className */
  className?: string;
}

/**
 * Skeleton Component
 *
 * A loading placeholder that displays a pulsing shape. The web counterpart of
 * `@sudobility/components-rn`'s `Skeleton`, with the same props, so shared
 * code (`@sudobility/ui/components`) can draw loading rows on both
 * platforms. Built on `SkeletonLoader`, which keeps its wider web API.
 *
 * @example
 * ```tsx
 * <Skeleton variant="text" width={200} />
 * <Skeleton variant="text" count={3} />
 * <Skeleton variant="circle" width={40} height={40} />
 * <Skeleton variant="rectangle" width="100%" height={72} />
 * ```
 */
export const Skeleton: React.FC<SkeletonProps> = props => (
  <SkeletonLoader {...props} />
);
Skeleton.displayName = 'Skeleton';

/** SkeletonText - Pre-configured text skeleton */
export const SkeletonText: React.FC<
  Omit<SkeletonProps, 'variant'> & { lines?: number }
> = ({ lines = 3, ...props }) => (
  <Skeleton variant='text' lines={lines} {...props} />
);

/** SkeletonAvatar - Pre-configured avatar skeleton */
export const SkeletonAvatar: React.FC<
  Omit<SkeletonProps, 'variant'>
> = props => <Skeleton variant='avatar' {...props} />;

/** SkeletonButton - Pre-configured button skeleton */
export const SkeletonButton: React.FC<
  Omit<SkeletonProps, 'variant'>
> = props => <Skeleton variant='button' width={100} {...props} />;

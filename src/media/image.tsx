import React, { useState, useEffect } from 'react';
import { PhotoIcon } from '@heroicons/react/24/outline';
import { cn } from '../lib/utils';

export interface ImageProps {
  /** Image source URL */
  src: string;
  /** Alt text */
  alt: string;
  /** Fallback image URL */
  fallback?: string;
  /** Width */
  width?: string | number;
  /** Height */
  height?: string | number;
  /** Object fit */
  objectFit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
  /**
   * Which part of the image stays in view when `objectFit` crops it
   * (`'top'` keeps a portrait's head). Default `'center'`.
   */
  objectPosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  /** Lazy loading */
  loading?: 'lazy' | 'eager';
  /** Show loading state */
  showLoader?: boolean;
  /** Rounded corners */
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  /** Border */
  border?: boolean;
  /** Additional className */
  className?: string;
  /** Callback when image loads */
  onLoad?: () => void;
  /** Callback when image errors */
  onError?: () => void;
  /** For tests: `data-testid` on the image's box, as React Native's `testID`. */
  testID?: string;
  /** The browser's own tooltip. React Native ignores it. */
  title?: string;
  /**
   * React Native (Android): the fade-in when the picture has loaded, in
   * milliseconds; 0 shows it at once. The web never fades and ignores it.
   */
  fadeDuration?: number;
}

/**
 * Image Component
 *
 * Image with lazy loading, error handling, and fallback support.
 * Shows loader and fallback states automatically.
 *
 * @example
 * ```tsx
 * <Image
 *   src="/avatar.jpg"
 *   alt="User avatar"
 *   width={100}
 *   height={100}
 *   rounded="full"
 * />
 * ```
 *
 * @example
 * ```tsx
 * <Image
 *   src={imageUrl}
 *   alt="Product image"
 *   fallback="/placeholder.png"
 *   loading="lazy"
 *   showLoader
 * />
 * ```
 */
export const Image: React.FC<ImageProps> = ({
  src,
  alt,
  fallback,
  width,
  height,
  objectFit = 'cover',
  objectPosition = 'center',
  loading = 'lazy',
  showLoader = true,
  rounded = 'none',
  border = false,
  className,
  onLoad,
  onError,
  testID,
  title,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src);

  // Reset state when src changes
  useEffect(() => {
    setIsLoading(true);
    setHasError(false);
    setCurrentSrc(src);
  }, [src]);

  const handleLoad = () => {
    setIsLoading(false);
    onLoad?.();
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);

    // Try fallback if available
    if (fallback && currentSrc !== fallback) {
      setCurrentSrc(fallback);
      setHasError(false);
      setIsLoading(true);
    }

    onError?.();
  };

  // Rounded classes
  const roundedClasses = {
    none: '',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-full',
  };

  // Object fit classes
  const objectFitClasses = {
    contain: 'object-contain',
    cover: 'object-cover',
    fill: 'object-fill',
    none: 'object-none',
    'scale-down': 'object-scale-down',
  };

  // Object position classes
  const objectPositionClasses = {
    center: 'object-center',
    top: 'object-top',
    bottom: 'object-bottom',
    left: 'object-left',
    right: 'object-right',
  };

  const containerStyles: React.CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
  };

  return (
    <div
      className={cn(
        'relative inline-block overflow-hidden',
        // Semantic tokens (not design's `ui.*`, whose un-themed fallback is
        // the gray palette), so the placeholder follows the app theme.
        'bg-muted',
        roundedClasses[rounded],
        border && 'border border-border',
        className
      )}
      style={containerStyles}
      data-testid={testID}
      title={title}
    >
      {/* Loading state */}
      {showLoader && isLoading && (
        <div className='absolute inset-0 flex items-center justify-center'>
          <div className='animate-pulse'>
            <PhotoIcon className='h-8 w-8 text-muted-foreground' />
          </div>
        </div>
      )}

      {/* Error state */}
      {hasError && (
        <div className='absolute inset-0 flex items-center justify-center'>
          <PhotoIcon className='h-8 w-8 text-muted-foreground' />
        </div>
      )}

      {/* Actual image */}
      {!hasError && (
        <img
          src={currentSrc}
          alt={alt}
          loading={loading}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            'w-full h-full',
            objectFitClasses[objectFit],
            objectPosition !== 'center' &&
              objectPositionClasses[objectPosition],
            isLoading && showLoader && 'opacity-0'
          )}
        />
      )}
    </div>
  );
};

import React from 'react';
import { cn } from '../lib/utils';
import { textVariants, ui } from '@sudobility/design';

export interface SectionHeaderProps {
  /** The header text/title */
  title: string;
  /** Optional callback for the "+" button */
  onAdd?: () => void;
  /** Optional tooltip/title for the add button */
  addButtonTooltip?: string;
  /** Optional loading indicator */
  loading?: boolean;
  /** Optional className for additional styling */
  className?: string;
}

/**
 * SectionHeader Component
 *
 * A reusable header component for sections with consistent styling.
 * Displays a title and an optional "+" action button.
 *
 * @example
 * ```tsx
 * <SectionHeader title="Emails" />
 * <SectionHeader title="Email Accounts" onAdd={handleAdd} addButtonTooltip="Add account" />
 * ```
 */
export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  onAdd,
  addButtonTooltip,
  loading,
  className,
}) => {
  return (
    <div className={cn('p-4 border-b', ui.border.default, className)}>
      {/* Fixed row height so headers line up whether or not they show the add button or spinner */}
      <div className='flex h-7 items-center justify-between'>
        <h2 className={cn(textVariants.heading.h4(), 'min-w-0 truncate')}>
          {title}
        </h2>
        <div className='flex flex-shrink-0 items-center space-x-2'>
          {loading && (
            <div className='w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin'></div>
          )}
          {onAdd && (
            <button
              onClick={onAdd}
              className={cn(
                'flex items-center justify-center p-1 rounded hover:bg-muted',
                ui.transition.default
              )}
              title={addButtonTooltip}
              aria-label={addButtonTooltip || 'Add'}
            >
              <svg
                className='w-5 h-5 text-muted-foreground'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M12 4v16m8-8H4'
                />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

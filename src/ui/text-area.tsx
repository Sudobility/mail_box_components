import React from 'react';
import { cn } from '../lib/utils';
import {
  dataAttributes,
  type DataAttributes,
  type InputHandle,
} from '../lib/element-props';

/** Tracking event data for textarea interactions */
export interface TextAreaTrackingData {
  /** Action performed */
  action: 'focus' | 'blur' | 'change';
  /** Optional custom label for tracking */
  trackingLabel?: string;
  /** Optional component context */
  componentName?: string;
}

export interface TextAreaProps {
  /** Current value */
  value: string;
  /** Callback when value changes */
  onChange: (value: string) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Number of visible rows */
  rows?: number;
  /** Disabled state */
  disabled?: boolean;
  /** Read-only state */
  readOnly?: boolean;
  /** Show character count */
  showCount?: boolean;
  /** Maximum character count */
  maxLength?: number;
  /** Resize behavior */
  resize?: 'none' | 'vertical' | 'horizontal' | 'both';
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Additional className */
  className?: string;
  /** The textarea's id (a `Label`'s `htmlFor` points at it). */
  id?: string;
  /** The textarea's accessible name, when no visible label names it. */
  'aria-label'?: string;
  /** Automatic capitalization (React Native maps `off` → `none`, `on` → `sentences`). */
  autoCapitalize?: 'off' | 'none' | 'on' | 'sentences' | 'words' | 'characters';
  /** Spell correction: `'on'` or `'off'`. */
  autoCorrect?: string;
  name?: string;
  required?: boolean;
  /** Spell checking of what is typed. */
  spellCheck?: boolean;
  /** Called when the field loses focus. */
  onBlur?: () => void;
  /** Called when the field takes focus. */
  onFocus?: () => void;
  /** Key presses in the field (`e.key`: `'Enter'`, `'Escape'`, …). */
  onKeyDown?: React.KeyboardEventHandler<HTMLTextAreaElement>;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
  /** The browser's own tooltip. React Native ignores it. */
  title?: string;
  autoFocus?: boolean;
  /** The action key of a soft keyboard. */
  enterKeyHint?:
    'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
  /**
   * A handle on the field: `focus()`, `blur()`, `select()` (all its text).
   * Any React ref.
   */
  handle?: React.Ref<InputHandle>;
  /** Selects the text whenever the field takes focus. */
  selectOnFocus?: boolean;
  /**
   * The bare field: the `<textarea>` alone (no wrapper, no character count)
   * with no look of its own, `className` on the element as its whole look.
   * `size`, `resize` and `showCount` are then ignored.
   */
  unstyled?: boolean;
  /**
   * A click or double click in the field does not reach a pressable row or
   * card around it. React Native: a touch in a field never does.
   */
  stopPressPropagation?: boolean;
  /** Additional textarea props */
  textareaProps?: React.TextareaHTMLAttributes<HTMLTextAreaElement>;
  /** Optional callback for tracking textarea interactions */
  onTrack?: (data: TextAreaTrackingData) => void;
  /** Custom label for tracking */
  trackingLabel?: string;
  /** Component name for tracking context */
  componentName?: string;
}

/**
 * TextArea Component
 *
 * Multi-line text input with character counting, resize options,
 * and consistent styling across the application.
 *
 * @example
 * ```tsx
 * <TextArea
 *   value={message}
 *   onChange={setMessage}
 *   placeholder="Write your message..."
 *   rows={5}
 * />
 * ```
 *
 * @example
 * ```tsx
 * <TextArea
 *   value={bio}
 *   onChange={setBio}
 *   showCount
 *   maxLength={500}
 *   placeholder="Tell us about yourself..."
 * />
 * ```
 */
export const TextArea: React.FC<TextAreaProps> = ({
  value,
  onChange,
  placeholder,
  rows = 4,
  disabled = false,
  readOnly = false,
  showCount = false,
  maxLength,
  resize = 'vertical',
  size = 'md',
  className,
  id,
  'aria-label': ariaLabel,
  autoCapitalize,
  autoCorrect,
  name,
  required,
  spellCheck,
  onBlur,
  onFocus,
  onKeyDown,
  testID,
  data,
  title,
  autoFocus,
  enterKeyHint,
  handle,
  selectOnFocus,
  unstyled = false,
  stopPressPropagation,
  textareaProps,
  onTrack,
  trackingLabel,
  componentName,
}) => {
  const field = React.useRef<HTMLTextAreaElement | null>(null);
  React.useImperativeHandle(
    handle,
    () => ({
      focus: () => field.current?.focus(),
      blur: () => field.current?.blur(),
      select: () => {
        field.current?.focus();
        field.current?.select();
      },
    }),
    []
  );
  const stop = stopPressPropagation
    ? (event: React.MouseEvent) => event.stopPropagation()
    : undefined;

  // Size configurations
  const sizeClasses = {
    sm: 'p-2 text-sm',
    md: 'p-3 text-base',
    lg: 'p-4 text-lg',
  };

  // Resize configurations
  const resizeClasses = {
    none: 'resize-none',
    vertical: 'resize-y',
    horizontal: 'resize-x',
    both: 'resize',
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;

    // Enforce maxLength if provided
    if (maxLength && newValue.length > maxLength) {
      return;
    }

    if (onTrack) {
      onTrack({
        action: 'change',
        trackingLabel,
        componentName,
      });
    }

    onChange(newValue);
  };

  const handleBlur = () => {
    if (onTrack) {
      onTrack({
        action: 'blur',
        trackingLabel,
        componentName,
      });
    }
    onBlur?.();
  };

  const characterCount = value.length;
  const showCountInfo = showCount || maxLength !== undefined;

  const fieldClassName = unstyled
    ? className
    : cn(
        'w-full rounded-lg border',
        'bg-background',
        'text-foreground',
        'placeholder:text-muted-foreground',
        'border-input',
        'focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent',
        'transition-colors duration-200',
        sizeClasses[size],
        resizeClasses[resize],
        disabled && 'opacity-50 cursor-not-allowed',
        readOnly && 'bg-muted cursor-default'
      );
  const textarea = (
    <textarea
      ref={field}
      id={id}
      title={title}
      autoFocus={autoFocus}
      enterKeyHint={enterKeyHint}
      onClick={stop}
      onDoubleClick={stop}
      aria-label={ariaLabel}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      value={value}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={
        onFocus || selectOnFocus
          ? event => {
              if (selectOnFocus) event.currentTarget.select();
              onFocus?.();
            }
          : undefined
      }
      onKeyDown={onKeyDown}
      name={name}
      required={required}
      spellCheck={spellCheck}
      data-testid={testID}
      {...dataAttributes(data)}
      placeholder={placeholder}
      rows={rows}
      disabled={disabled}
      readOnly={readOnly}
      maxLength={maxLength}
      className={fieldClassName}
      {...textareaProps}
    />
  );
  if (unstyled) return textarea;

  return (
    <div className={cn('w-full', className)}>
      {textarea}

      {/* Character count */}
      {showCountInfo && (
        <div className='flex justify-end mt-1'>
          <span
            className={cn(
              'text-xs',
              maxLength && characterCount > maxLength * 0.9
                ? 'text-warning'
                : 'text-muted-foreground',
              maxLength && characterCount >= maxLength && 'text-destructive'
            )}
          >
            {characterCount}
            {maxLength && ` / ${maxLength}`}
          </span>
        </div>
      )}
    </div>
  );
};

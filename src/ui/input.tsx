import * as React from 'react';
import { cn } from '../lib/utils';
import { variants as v } from '@sudobility/design';

/** Tracking event data for input interactions */
export interface InputTrackingData {
  /** Action performed */
  action: 'focus' | 'blur' | 'change';
  /** Optional custom label for tracking */
  trackingLabel?: string;
  /** Optional component context */
  componentName?: string;
}

/** Props for the Input component, extending native input attributes with optional tracking. */
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /*
    Declared here, not only inherited, so @sudobility/ui's contract
    generator compares them with the React Native Input, which maps each to
    its native props (keyboard, secure entry, autofill).
  */
  /** The input type. On React Native it picks the keyboard and autofill defaults. */
  type?: React.HTMLInputTypeAttribute;
  /** Automatic capitalization (React Native maps `off` → `none`, `on` → `sentences`). */
  autoCapitalize?: 'off' | 'none' | 'on' | 'sentences' | 'words' | 'characters';
  /** The autofill token. */
  autoComplete?: React.HTMLInputAutoCompleteAttribute;
  /** Optional callback for tracking input interactions */
  onTrack?: (data: InputTrackingData) => void;
  /** Custom label for tracking */
  trackingLabel?: string;
  /** Component name for tracking context */
  componentName?: string;
}

/** A styled text input with optional interaction tracking for analytics. */
const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      onTrack,
      trackingLabel,
      componentName,
      onBlur,
      onChange,
      ...props
    },
    ref
  ) => {
    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      if (onTrack) {
        onTrack({
          action: 'blur',
          trackingLabel,
          componentName,
        });
      }
      onBlur?.(e);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (onTrack) {
        onTrack({
          action: 'change',
          trackingLabel,
          componentName,
        });
      }
      onChange?.(e);
    };

    return (
      <input
        type={type}
        className={cn(v.input.default(), className)}
        ref={ref}
        onBlur={handleBlur}
        onChange={handleChange}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };

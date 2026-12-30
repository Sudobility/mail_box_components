import * as React from 'react';
import { cn } from '../lib/utils';
import { variants as v } from '@sudobility/design';
import {
  dataAttributes,
  type DataAttributes,
  type InputHandle,
} from '../lib/element-props';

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
  /** The bounds of a number or date input. React Native ignores them. */
  min?: number | string;
  max?: number | string;
  /** Shows the value without letting it be edited. */
  readOnly?: boolean;
  required?: boolean;
  /** Spell checking of what is typed. */
  spellCheck?: boolean;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
  /** The step of a number input (`'any'`: no step). React Native ignores it. */
  step?: number | string;
  /** Marks the value as invalid for assistive technology. */
  'aria-invalid'?: boolean;
  /** The browser's own tooltip. React Native ignores it. */
  title?: string;
  /**
   * A handle on the field: `focus()`, `blur()`, `select()` (all its text).
   * Any React ref. (`ref` stays the platform's own element.)
   */
  handle?: React.Ref<InputHandle>;
  /** Selects the text whenever the field takes focus. */
  selectOnFocus?: boolean;
  /**
   * No look of its own (no border, padding, colours or focus ring):
   * `className` is the whole look, for a field drawn inline in a row.
   */
  unstyled?: boolean;
  /**
   * A click or double click in the field does not reach a pressable row or
   * card around it. React Native: a touch in a field never does.
   */
  stopPressPropagation?: boolean;
  /** A double click in the field. React Native: never called. */
  onDoubleClick?: () => void;
  /**
   * React Native: a field of several lines. The web's `<input>` has one
   * line and ignores it (and `numberOfLines`): use `TextArea` there.
   */
  multiline?: boolean;
  numberOfLines?: number;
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
      testID,
      data,
      handle,
      selectOnFocus,
      unstyled,
      stopPressPropagation,
      onFocus,
      onClick,
      onDoubleClick,
      multiline: _multiline,
      numberOfLines: _numberOfLines,
      ...props
    },
    ref
  ) => {
    const field = React.useRef<HTMLInputElement | null>(null);
    React.useImperativeHandle(ref, () => field.current as HTMLInputElement, []);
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
        className={unstyled ? className : cn(v.input.default(), className)}
        ref={field}
        onBlur={handleBlur}
        onChange={handleChange}
        onFocus={
          selectOnFocus
            ? event => {
                event.currentTarget.select();
                onFocus?.(event);
              }
            : onFocus
        }
        onClick={
          stopPressPropagation
            ? event => {
                event.stopPropagation();
                onClick?.(event);
              }
            : onClick
        }
        onDoubleClick={
          stopPressPropagation || onDoubleClick
            ? event => {
                if (stopPressPropagation) event.stopPropagation();
                onDoubleClick?.();
              }
            : undefined
        }
        data-testid={testID}
        {...dataAttributes(data)}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };

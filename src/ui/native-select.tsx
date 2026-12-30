import React from 'react';
import { cn } from '../lib/utils';
import { dataAttributes, type DataAttributes } from '../lib/element-props';

/**
 * NativeSelect: the platform's own select over a list of options.
 *
 * One interface on both platforms (the React Native twin in
 * `@sudobility/components-rn` takes the same props):
 *
 * - **Web (this file):** the browser's `<select>`, with `<optgroup>`
 *   headings for groups and a disabled first option for the `placeholder`.
 *   It carries the test id, so a browser test can `selectOption` on it.
 * - **React Native:** the package's `Select` (the system menu, a menu
 *   beside the control, or a sheet) over the flattened options; group
 *   headings are not drawn.
 *
 * `className` replaces the control's default look when given.
 *
 * @example
 * ```tsx
 * <NativeSelect
 *   aria-label="Instrument"
 *   value={instrument}
 *   onChange={setInstrument}
 *   options={[{ label: 'Strings', options: [{ value: 'violin', label: 'Violin' }] }]}
 * />
 * ```
 */

/** One choice of a `NativeSelect`. */
export interface NativeSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/** A heading with its options. React Native draws the options without it. */
export interface NativeSelectGroup {
  /** Stable key; the label when left out. */
  key?: string;
  label: string;
  options: readonly NativeSelectOption[];
}

export interface NativeSelectProps {
  /** The control's accessible name. */
  'aria-label'?: string;
  /** The chosen value; `null` is "nothing chosen". */
  value: string | null;
  onChange: (value: string) => void;
  options: readonly (NativeSelectOption | NativeSelectGroup)[];
  /** Shown while `value` matches no option. */
  placeholder?: string;
  disabled?: boolean;
  /** The control's classes; replaces the default look. */
  className?: string;
  id?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
}

export const NativeSelect: React.FC<NativeSelectProps> = ({
  'aria-label': ariaLabel,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className,
  id,
  testID,
  data,
}) => (
  <select
    id={id}
    aria-label={ariaLabel}
    data-testid={testID}
    {...dataAttributes(data)}
    className={cn(
      className ??
        'w-full rounded border border-border bg-background px-2 py-1 text-foreground'
    )}
    value={value ?? ''}
    disabled={disabled}
    onChange={event => onChange(event.currentTarget.value)}
  >
    {placeholder === undefined ? null : (
      <option value='' disabled>
        {placeholder}
      </option>
    )}
    {options.map(entry =>
      'options' in entry ? (
        <optgroup key={entry.key ?? entry.label} label={entry.label}>
          {entry.options.map(option => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </optgroup>
      ) : (
        <option key={entry.value} value={entry.value} disabled={entry.disabled}>
          {entry.label}
        </option>
      )
    )}
  </select>
);

NativeSelect.displayName = 'NativeSelect';

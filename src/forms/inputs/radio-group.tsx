import React, { useContext, useId, useRef, KeyboardEvent } from 'react';
import { cn } from '../../lib/utils';
import { colors, textVariants } from '@sudobility/design';

export interface RadioOption {
  /** Option value */
  value: string;
  /** Option label */
  label: string;
  /** Option description */
  description?: string;
  /** Disabled state for this option */
  disabled?: boolean;
}

export interface RadioGroupProps {
  /** Group name (for radio buttons) */
  name?: string;
  /** Currently selected value */
  value: string;
  /** Callback when selection changes */
  onChange: (value: string) => void;
  /**
   * Array of options, drawn as a list of radio rows. Leave it out and pass
   * `Radio` children instead for options with content of their own (tiles
   * with an image, cards).
   */
  options?: RadioOption[];
  /**
   * `Radio` elements: the compound form. The group is then a `<fieldset>`
   * whose `<legend>` is `label`, and `className` lays the radios out.
   */
  children?: React.ReactNode;
  /** Group label */
  label?: string;
  /** Keeps `label` for assistive technology only (compound form). */
  hideLabel?: boolean;
  /** Layout orientation */
  orientation?: 'vertical' | 'horizontal';
  /** Disabled state for entire group */
  disabled?: boolean;
  /** Error state */
  error?: boolean;
  /** Error message */
  errorMessage?: string;
  /** Required field */
  required?: boolean;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Custom option renderer */
  renderOption?: (option: RadioOption) => React.ReactNode;
  /** Additional className */
  className?: string;
}

/**
 * RadioGroup Component
 *
 * Group of radio buttons with consistent styling and layout.
 * Supports vertical and horizontal orientations with descriptions.
 *
 * @example
 * ```tsx
 * <RadioGroup
 *   name="plan"
 *   value={selectedPlan}
 *   onChange={setSelectedPlan}
 *   options={[
 *     { value: 'free', label: 'Free Plan', description: 'Basic features' },
 *     { value: 'pro', label: 'Pro Plan', description: 'Advanced features' },
 *   ]}
 * />
 * ```
 *
 * @example
 * ```tsx
 * <RadioGroup
 *   name="theme"
 *   value={theme}
 *   onChange={setTheme}
 *   options={[
 *     { value: 'light', label: 'Light' },
 *     { value: 'dark', label: 'Dark' },
 *     { value: 'auto', label: 'Auto' },
 *   ]}
 *   orientation="horizontal"
 * />
 * ```
 */
interface RadioGroupContextValue {
  name: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}

const RadioGroupContext = React.createContext<RadioGroupContextValue | null>(
  null
);

export interface RadioProps {
  /** The value the group takes when this radio is chosen. */
  value: string;
  /** What the radio shows: any content (an image, a caption). */
  children?: React.ReactNode;
  /** The accessible name, when the children do not say it. */
  label?: string;
  disabled?: boolean;
  /** Classes of the radio's box (the `<label>` around the content). */
  className?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

/**
 * Radio: one option of a compound `RadioGroup`.
 *
 * A native radio input (visually hidden) inside the `<label>` that draws the
 * option, so a click anywhere on it chooses it, the arrow keys move through
 * the group and a screen reader announces "radio, 2 of 5, checked". The
 * label takes an outline while its input has keyboard focus. The React
 * Native twin is a pressable with the `radio` role and the checked state.
 *
 * @example
 * ```tsx
 * <RadioGroup label="Hairstyle" hideLabel value={id} onChange={setId}>
 *   <Radio value="bob" label="Bob"><img … /></Radio>
 *   <Radio value="afro" label="Afro"><img … /></Radio>
 * </RadioGroup>
 * ```
 */
export const Radio: React.FC<RadioProps> = ({
  value,
  children,
  label,
  disabled = false,
  className,
  testID,
}) => {
  const group = useContext(RadioGroupContext);
  if (!group) {
    throw new Error('Radio must be rendered inside a RadioGroup');
  }
  const isDisabled = group.disabled || disabled;
  return (
    <label
      data-testid={testID}
      data-state={group.value === value ? 'checked' : 'unchecked'}
      className={cn(
        'relative cursor-pointer',
        'focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring',
        isDisabled && 'cursor-not-allowed opacity-50',
        className
      )}
    >
      <input
        type='radio'
        className='sr-only'
        name={group.name}
        value={value}
        aria-label={label}
        checked={group.value === value}
        disabled={isDisabled}
        onChange={() => group.onChange(value)}
      />
      {children}
    </label>
  );
};

export const RadioGroup: React.FC<RadioGroupProps> = ({
  name,
  value,
  onChange,
  options,
  children,
  label,
  hideLabel = false,
  orientation = 'vertical',
  disabled = false,
  error = false,
  errorMessage,
  required = false,
  size = 'md',
  renderOption,
  className,
}) => {
  const groupRef = useRef<HTMLDivElement>(null);
  const generatedName = useId();

  // Size configurations
  const sizeClasses = {
    sm: {
      radio: 'w-4 h-4',
      label: 'text-sm',
      description: 'text-xs',
    },
    md: {
      radio: 'w-5 h-5',
      label: 'text-base',
      description: 'text-sm',
    },
    lg: {
      radio: 'w-6 h-6',
      label: 'text-lg',
      description: 'text-base',
    },
  };

  const sizeConfig = sizeClasses[size];

  const handleChange = (optionValue: string, isDisabled: boolean) => {
    if (!disabled && !isDisabled) {
      onChange(optionValue);
    }
  };

  // The compound form: native radios in a fieldset. The browser moves
  // through same-named radios with the arrow keys and checks the one it
  // lands on, which arrives here as that radio's change.
  if (options === undefined) {
    return (
      <RadioGroupContext.Provider
        value={{
          name: name ?? generatedName,
          value,
          onChange: next => {
            if (!disabled) onChange(next);
          },
          disabled,
        }}
      >
        <fieldset
          disabled={disabled}
          aria-required={required || undefined}
          aria-invalid={error || undefined}
          className={cn('m-0 min-w-0 border-0 p-0', className)}
        >
          {label && (
            <legend
              className={
                hideLabel ? 'sr-only' : cn('mb-2', textVariants.label.default())
              }
            >
              {label}
              {required && <span className='text-destructive ml-1'>*</span>}
            </legend>
          )}
          {children}
          {errorMessage && (
            <p className={cn('mt-1', textVariants.label.error())}>
              {errorMessage}
            </p>
          )}
        </fieldset>
      </RadioGroupContext.Provider>
    );
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    const enabledOptions = options.filter(opt => !opt.disabled && !disabled);
    const currentEnabledIndex = enabledOptions.findIndex(
      opt => opt.value === options[index].value
    );

    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIndex = (currentEnabledIndex + 1) % enabledOptions.length;
      onChange(enabledOptions[nextIndex].value);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIndex =
        (currentEnabledIndex - 1 + enabledOptions.length) %
        enabledOptions.length;
      onChange(enabledOptions[prevIndex].value);
    }
  };

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <div className='mb-2'>
          <span className={textVariants.label.default()}>
            {label}
            {required && <span className='text-destructive ml-1'>*</span>}
          </span>
        </div>
      )}
      <div
        ref={groupRef}
        className={cn(
          orientation === 'horizontal'
            ? 'flex flex-row gap-4'
            : 'flex flex-col space-y-2'
        )}
        role='radiogroup'
      >
        {options.map((option, index) => {
          const isDisabled = disabled || option.disabled;
          const isChecked = value === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                'flex items-start cursor-pointer',
                isDisabled && 'opacity-50 cursor-not-allowed',
                error && colors.component.input.default.error
              )}
            >
              <input
                type='radio'
                name={name ?? 'radio-group'}
                value={option.value}
                checked={isChecked}
                onChange={() => handleChange(option.value, !!option.disabled)}
                onKeyDown={e => handleKeyDown(e, index)}
                disabled={isDisabled}
                className={cn(
                  'mt-0.5 mr-2',
                  sizeConfig.radio,
                  'text-primary',
                  colors.component.input.default.base,
                  colors.component.input.default.dark,
                  colors.component.input.default.focus,
                  'transition-colors',
                  error && colors.component.input.default.error,
                  isDisabled && 'cursor-not-allowed'
                )}
              />
              <div className='flex-1 min-w-0'>
                {renderOption ? (
                  renderOption(option)
                ) : (
                  <>
                    <span
                      className={cn(
                        textVariants.label.default(),
                        sizeConfig.label
                      )}
                    >
                      {option.label}
                    </span>
                    {option.description && (
                      <p
                        className={cn(
                          textVariants.label.helper(),
                          'mt-0.5',
                          sizeConfig.description
                        )}
                      >
                        {option.description}
                      </p>
                    )}
                  </>
                )}
              </div>
            </label>
          );
        })}
      </div>
      {errorMessage && (
        <p className={cn('mt-1', textVariants.label.error())}>{errorMessage}</p>
      )}
    </div>
  );
};

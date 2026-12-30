import * as React from 'react';
import { Root, Thumb } from '@radix-ui/react-switch';
import { cn } from '../lib/utils';
import { colors } from '@sudobility/design';

/** Tracking event data for switch interactions */
export interface SwitchTrackingData {
  /** Action performed */
  action: 'toggle';
  /** Optional custom label for tracking */
  trackingLabel?: string;
  /** Optional component context */
  componentName?: string;
}

export interface SwitchProps extends React.ComponentPropsWithoutRef<
  typeof Root
> {
  /** Optional callback for tracking switch toggle */
  onTrack?: (data: SwitchTrackingData) => void;
  /** Custom label for tracking */
  trackingLabel?: string;
  /** Component name for tracking context */
  componentName?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

const Switch = React.forwardRef<React.ElementRef<typeof Root>, SwitchProps>(
  (
    {
      className,
      onTrack,
      testID,
      trackingLabel,
      componentName,
      onCheckedChange,
      ...props
    },
    ref
  ) => {
    const handleCheckedChange = (checked: boolean) => {
      if (onTrack) {
        onTrack({
          action: 'toggle',
          trackingLabel,
          componentName,
        });
      }
      onCheckedChange?.(checked);
    };

    return (
      <Root
        data-testid={testID}
        className={cn(
          'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
          colors.component.button.primary.focus,
          'data-[state=checked]:bg-primary',
          // `input`, not `muted`: some themes (Swiss) put muted within a
          // percent of the background, and the thumb is drawn in background.
          'data-[state=unchecked]:bg-input',
          'ring-offset-background',
          className
        )}
        onCheckedChange={handleCheckedChange}
        {...props}
        ref={ref}
      >
        <Thumb
          className={cn(
            'pointer-events-none block h-5 w-5 rounded-full border border-input bg-background shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0'
          )}
        />
      </Root>
    );
  }
);
Switch.displayName = Root.displayName;

export { Switch };

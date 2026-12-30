import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from '@heroicons/react/20/solid';
import { cn } from '../lib/utils';
import { variants } from '@sudobility/design';
import { dataAttributes, type DataAttributes } from '../lib/element-props';

/** What the trigger and the items take besides Radix's own props. */
interface SelectPartExtras {
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /** `data-*` attributes. React Native ignores them. */
  data?: DataAttributes;
}

/** Tracking event data for select interactions */
export interface SelectTrackingData {
  /** Action performed */
  action: 'change';
  /** Optional custom label for tracking */
  trackingLabel?: string;
  /** Optional component context */
  componentName?: string;
}

export interface SelectProps extends SelectPrimitive.SelectProps {
  /** Optional callback for tracking select value changes */
  onTrack?: (data: SelectTrackingData) => void;
  /** Custom label for tracking */
  trackingLabel?: string;
  /** Component name for tracking context */
  componentName?: string;
  /** Select compound component children (SelectTrigger, SelectContent, etc.) */
  children?: React.ReactNode;
}

const Select: React.FC<SelectProps> = ({
  onTrack,
  trackingLabel,
  componentName,
  onValueChange,
  children,
  ...props
}) => {
  const handleValueChange = (value: string) => {
    if (onTrack) {
      onTrack({
        action: 'change',
        trackingLabel,
        componentName,
      });
    }
    onValueChange?.(value);
  };

  return (
    <SelectPrimitive.Root onValueChange={handleValueChange} {...props}>
      {children}
    </SelectPrimitive.Root>
  );
};

const SelectGroup = SelectPrimitive.Group;

const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> &
    SelectPartExtras & {
      /** Marks the choice as invalid for assistive technology. */
      'aria-invalid'?: boolean;
    }
>(({ className, children, testID, data, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    data-testid={testID}
    {...dataAttributes(data)}
    className={cn(
      'flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ring-offset-background transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1',
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <ChevronDownIcon className='h-4 w-4 opacity-50 ml-2 flex-shrink-0' />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectScrollUpButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollUpButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn(
      'flex cursor-default items-center justify-center py-1',
      className
    )}
    {...props}
  >
    <ChevronUpIcon className='h-4 w-4' />
  </SelectPrimitive.ScrollUpButton>
));
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName;

const SelectScrollDownButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollDownButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn(
      'flex cursor-default items-center justify-center py-1',
      className
    )}
    {...props}
  >
    <ChevronDownIcon className='h-4 w-4' />
  </SelectPrimitive.ScrollDownButton>
));
SelectScrollDownButton.displayName =
  SelectPrimitive.ScrollDownButton.displayName;

/** How tall the menu wants to be at most (`max-h-96`), in px: what it is measured against before it is laid out. */
const MENU_MAX_HEIGHT = 384;
/** Room the menu leaves between itself and the edge of the window. */
const MENU_EDGE_GAP = 8;

/**
 * Which side of its trigger a menu opens on: below, unless there is not room for it there and there is more room
 * above. `wanted` is the height the menu would like (its content, capped).
 */
export function chooseMenuSide(
  trigger: { top: number; bottom: number },
  viewportHeight: number,
  wanted: number
): 'top' | 'bottom' {
  const below = viewportHeight - trigger.bottom - MENU_EDGE_GAP;
  const above = trigger.top - MENU_EDGE_GAP;
  return below < wanted && above > below ? 'top' : 'bottom';
}

const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  Omit<
    React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>,
    'onCloseAutoFocus'
  > & {
    /**
     * Called when the menu closes, before keyboard focus goes back to the
     * trigger: `event.preventDefault()` leaves focus where the handler put
     * it. React Native moves no focus and never calls it.
     */
    onCloseAutoFocus?: (event: { preventDefault(): void }) => void;
  }
>(({ className, children, position = 'popper', side, ...props }, ref) => {
  const [autoSide, setAutoSide] = React.useState<'top' | 'bottom'>('bottom');

  // The content element exists only while the menu is open, so this runs on every opening (an effect with no
  // dependencies ran once, when the closed select mounted, found no content and never chose a side at all).
  // It runs while React attaches the element, before the browser paints.
  const handleRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      if (typeof ref === 'function') ref(node);
      else if (ref)
        (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
      if (!node || side) return;
      const trigger = document.querySelector<HTMLElement>(
        '[role="combobox"][data-state="open"]'
      );
      if (!trigger) return;
      const wanted = Math.min(
        MENU_MAX_HEIGHT,
        node.scrollHeight || MENU_MAX_HEIGHT
      );
      setAutoSide(
        chooseMenuSide(
          trigger.getBoundingClientRect(),
          window.innerHeight,
          wanted
        )
      );
    },
    [ref, side]
  );

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={handleRef}
        className={cn(
          variants.overlays.dropdown.menu(),
          // `relative`, replacing the variant's `absolute`: the positioning wrapper around the menu takes its size
          // from the menu, and an absolute menu gives it none. A wrapper of no height placed ABOVE the trigger
          // still let the menu hang down from it, over the trigger and off the window.
          'relative z-[1000000] max-h-96 overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
          position === 'popper' &&
            // `min-w`, not `w`: the menu should never be narrower than its own
            // items. Pinning it to the trigger's width broke any select whose
            // trigger is small -- an icon-only trigger produced a menu about
            // 30px wide, clipping every label in it.
            'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1 min-w-[var(--radix-select-trigger-width)]',
          className
        )}
        position={position}
        side={side ?? autoSide}
        collisionPadding={MENU_EDGE_GAP}
        // Never taller than the room on the side it opened on: the list scrolls inside the menu instead of running
        // off the window. As a style, not a class: an arbitrary-value class exists only in an app whose Tailwind
        // build happens to scan this file.
        style={{
          maxHeight:
            'min(24rem, var(--radix-select-content-available-height, 24rem))',
          ...props.style,
        }}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            variants.overlays.dropdown.itemContainer(),
            position === 'popper' &&
              'h-[var(--radix-select-trigger-height)] w-full'
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
});
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Label
    ref={ref}
    className={cn(variants.overlays.dropdown.header(), 'py-1.5', className)}
    {...props}
  />
));
SelectLabel.displayName = SelectPrimitive.Label.displayName;

const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item> & SelectPartExtras
>(({ className, children, testID, data, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    data-testid={testID}
    {...dataAttributes(data)}
    className={cn(
      variants.overlays.dropdown.item(),
      'relative select-none justify-between pr-8 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...props}
  >
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>

    <span className='absolute right-2 flex h-3.5 w-3.5 items-center justify-center'>
      <SelectPrimitive.ItemIndicator>
        <CheckIcon className='h-4 w-4' />
      </SelectPrimitive.ItemIndicator>
    </span>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

const SelectSeparator = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={cn('my-1 h-px bg-border', className)}
    {...props}
  />
));
SelectSeparator.displayName = SelectPrimitive.Separator.displayName;

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
};

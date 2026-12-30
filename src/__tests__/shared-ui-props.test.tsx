/**
 * The props and components added so shared `@sudobility/ui` code needs no
 * per-platform file (the React Native twins are in
 * `@sudobility/components-rn`, same names).
 */
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pressable } from '../ui/pressable';
import { Button } from '../ui/button';
import { Box } from '../ui/box';
import { Text } from '../ui/text';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { TextArea } from '../ui/text-area';
import { ScrollArea } from '../ui/scroll-area';
import { LevelSlider } from '../ui/level-slider';
import { Image } from '../media/image';
import { LazyFlatList } from '../ui/lazy-flat-list';
import { SwipeActions } from '../ui/swipe-actions';
import { ActionMenu } from '../ui/action-menu';
import { Radio, RadioGroup } from '../forms/inputs/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

describe('Pressable', () => {
  it('reports pressed, selected and checked, and takes a title', () => {
    render(
      <>
        <Pressable aria-pressed title='Toggle it' testID='toggle'>
          x
        </Pressable>
        <Pressable role='tab' aria-selected={false} testID='tab'>
          y
        </Pressable>
        <Pressable role='radio' aria-checked testID='radio'>
          z
        </Pressable>
      </>
    );
    const toggle = screen.getByTestId('toggle');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(toggle).toHaveAttribute('title', 'Toggle it');
    expect(screen.getByTestId('tab')).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByTestId('radio')).toHaveAttribute('aria-checked', 'true');
  });

  it('accepts the React Native only props and keeps them off the DOM', () => {
    const onLongPress = vi.fn();
    const onClick = vi.fn();
    render(
      <Pressable
        testID='p'
        onClick={onClick}
        onLongPress={onLongPress}
        activeOpacity={0.6}
      >
        x
      </Pressable>
    );
    const el = screen.getByTestId('p');
    expect(el).not.toHaveAttribute('activeopacity');
    expect(el).not.toHaveAttribute('onlongpress');
    fireEvent.click(el);
    fireEvent.contextMenu(el);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it('keeps the same props on a link', () => {
    render(
      <Pressable href='/a' aria-pressed={false} title='Go' testID='link'>
        x
      </Pressable>
    );
    const link = screen.getByTestId('link');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('title', 'Go');
    expect(link).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('Button', () => {
  it('draws a spinner, disables and says busy while loading', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick} testID='pay' title='Pay now'>
        Pay
      </Button>
    );
    const button = screen.getByTestId('pay');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('title', 'Pay now');
    expect(button.querySelector('[data-slot="button-spinner"]')).toBeTruthy();
    expect(button).toHaveTextContent('Pay');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('has no spinner and stays enabled otherwise', () => {
    render(<Button aria-pressed>Go</Button>);
    const button = screen.getByRole('button', { name: 'Go' });
    expect(button).toBeEnabled();
    expect(button).not.toHaveAttribute('aria-busy');
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button.querySelector('[data-slot="button-spinner"]')).toBeNull();
  });

  it('keeps disabled when not loading, and a loading link is disabled', () => {
    const { rerender } = render(<Button disabled>Go</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
    rerender(
      <Button href='/x' loading>
        Go
      </Button>
    );
    const link = screen.getByText('Go').closest('a');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).not.toHaveAttribute('href');
  });
});

describe('Box', () => {
  it('renders the element, role, name, id and test id', () => {
    render(
      <Box
        as='section'
        role='group'
        aria-label='Step options'
        id='opts'
        testID='box'
      >
        x
      </Box>
    );
    const box = screen.getByRole('group', { name: 'Step options' });
    expect(box.tagName).toBe('SECTION');
    expect(box).toHaveAttribute('id', 'opts');
    expect(screen.getByTestId('box')).toBe(box);
  });

  it('renders list, form and fieldset elements, and takes clicks', () => {
    const onClick = vi.fn();
    const { container } = render(
      <Box as='ul' onClick={onClick}>
        <Box as='li'>one</Box>
      </Box>
    );
    expect(container.querySelector('ul > li')).toHaveTextContent('one');
    fireEvent.click(screen.getByText('one'));
    expect(onClick).toHaveBeenCalledTimes(1);
    const { container: second } = render(
      <Box as='form'>
        <Box as='fieldset'>
          <Box as='legend'>Legend</Box>
        </Box>
      </Box>
    );
    expect(second.querySelector('form > fieldset > legend')).toHaveTextContent(
      'Legend'
    );
  });

  it('is still a plain div by default', () => {
    const { container } = render(<Box>x</Box>);
    const div = container.firstElementChild as HTMLElement;
    expect(div.tagName).toBe('DIV');
    expect(div).not.toHaveAttribute('role');
    expect(div).not.toHaveAttribute('data-testid');
  });
});

describe('Input, TextArea', () => {
  it('Input takes min, max and readOnly', () => {
    render(
      <Input
        type='number'
        min={1}
        max={9}
        readOnly
        aria-label='n'
        value='3'
        onChange={() => {}}
      />
    );
    const input = screen.getByLabelText('n');
    expect(input).toHaveAttribute('min', '1');
    expect(input).toHaveAttribute('max', '9');
    expect(input).toHaveAttribute('readonly');
  });

  it('TextArea takes rows', () => {
    render(<TextArea aria-label='t' value='' onChange={() => {}} rows={3} />);
    expect(screen.getByLabelText('t')).toHaveAttribute('rows', '3');
  });
});

describe('Select', () => {
  it('names the trigger, takes its id and shows the placeholder', () => {
    render(
      <Select>
        <SelectTrigger aria-label='Country' id='country'>
          <SelectValue placeholder='Any country' />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='fr'>France</SelectItem>
        </SelectContent>
      </Select>
    );
    const trigger = screen.getByRole('combobox', { name: 'Country' });
    expect(trigger).toHaveAttribute('id', 'country');
    expect(trigger).toHaveTextContent('Any country');
  });
});

describe('ScrollArea', () => {
  it('is a named region with aria-label and ignores the RN prop', () => {
    render(
      <ScrollArea aria-label='Step' keyboardShouldPersistTaps='handled'>
        x
      </ScrollArea>
    );
    const region = screen.getByRole('region', { name: 'Step' });
    expect(region).not.toHaveAttribute('keyboardshouldpersisttaps');
  });

  it('has no role without a name', () => {
    const { container } = render(<ScrollArea>x</ScrollArea>);
    expect(container.firstElementChild).not.toHaveAttribute('role');
  });
});

describe('LevelSlider', () => {
  it('takes an id and the value in words', () => {
    render(
      <LevelSlider
        label='Likeness'
        id='likeness'
        aria-valuetext='Close'
        value={0.5}
        onChange={() => {}}
      />
    );
    const slider = screen.getByRole('slider', { name: 'Likeness' });
    expect(slider).toHaveAttribute('id', 'likeness');
    expect(slider).toHaveAttribute('aria-valuetext', 'Close');
  });
});

describe('Image', () => {
  it('positions the cropped image', () => {
    const { rerender } = render(
      <Image src='/a.png' alt='a' objectPosition='top' />
    );
    expect(screen.getByAltText('a')).toHaveClass('object-cover', 'object-top');
    rerender(<Image src='/a.png' alt='a' />);
    expect(screen.getByAltText('a')).not.toHaveClass('object-top');
    expect(screen.getByAltText('a')).not.toHaveClass('object-center');
  });
});

describe('LazyFlatList', () => {
  const items = ['a', 'b', 'c'];
  const common = {
    items,
    keyExtractor: (item: string) => item,
    renderItem: (item: string) => <span>{item}</span>,
  };

  it('renders a header above the items and a grid of columns', () => {
    const { container } = render(
      <LazyFlatList
        {...common}
        header={<p>Header</p>}
        numColumns={3}
        gap={6}
        className='list'
      />
    );
    const list = container.querySelector('.list') as HTMLElement;
    expect(list.previousElementSibling).toHaveTextContent('Header');
    expect(list.style.display).toBe('grid');
    expect(list.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
    expect(list.style.gap).toBe('6px');
    expect(list.children).toHaveLength(3);
  });

  it('applies the content paddings and ignores pull to refresh', () => {
    const onRefresh = vi.fn();
    const { container } = render(
      <LazyFlatList
        {...common}
        className='list'
        onRefresh={onRefresh}
        refreshing
        contentContainerStyle={{
          paddingTop: 4,
          paddingHorizontal: 16,
          paddingBottom: 34,
        }}
      />
    );
    const list = container.querySelector('.list') as HTMLElement;
    expect(list.style.paddingTop).toBe('4px');
    expect(list.style.paddingLeft).toBe('16px');
    expect(list.style.paddingRight).toBe('16px');
    expect(list.style.paddingBottom).toBe('34px');
    expect(list.style.display).toBe('');
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('centres the content when asked', () => {
    const { container } = render(
      <LazyFlatList
        {...common}
        className='list'
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
      />
    );
    const list = container.querySelector('.list') as HTMLElement;
    expect(list.style.display).toBe('flex');
    expect(list.style.flexDirection).toBe('column');
    expect(list.style.justifyContent).toBe('center');
    expect(list.style.flexGrow).toBe('1');
  });

  it('keeps the header with the empty state, and the bare empty state without one', () => {
    const { container, rerender } = render(
      <LazyFlatList
        {...common}
        items={[]}
        header={<p>Header</p>}
        empty={<p>None</p>}
      />
    );
    expect(container).toHaveTextContent('HeaderNone');
    rerender(<LazyFlatList {...common} items={[]} empty={<p>None</p>} />);
    expect(container.innerHTML).toBe('<p>None</p>');
  });

  it('has no inline style by default', () => {
    const { container } = render(<LazyFlatList {...common} className='list' />);
    expect(container.querySelector('.list')).not.toHaveAttribute('style');
  });
});

describe('SwipeActions', () => {
  it('renders the row alone', () => {
    const renderActions = vi.fn(() => <span>Delete</span>);
    const { container } = render(
      <SwipeActions renderActions={renderActions} actionsWidth={80}>
        <p>Row</p>
      </SwipeActions>
    );
    expect(container.innerHTML).toBe('<p>Row</p>');
    expect(renderActions).not.toHaveBeenCalled();
  });
});

describe('ActionMenu', () => {
  const setup = (open = true) => {
    const onClose = vi.fn();
    const edit = vi.fn();
    const remove = vi.fn();
    const view = render(
      <ActionMenu
        open={open}
        onClose={onClose}
        title='Washer 3'
        cancelLabel='Never mind'
        items={[
          { label: 'Edit', onClick: edit },
          { label: 'Delete', onClick: remove, destructive: true },
          { label: 'Archive', onClick: () => {}, disabled: true },
        ]}
      />
    );
    return { onClose, edit, remove, ...view };
  };

  it('renders nothing while closed', () => {
    setup(false);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('shows the title, the actions and Cancel, focus on the first', () => {
    setup();
    expect(screen.getByRole('menu', { name: 'Washer 3' })).toBeInTheDocument();
    const items = screen.getAllByRole('menuitem');
    expect(items.map(i => i.textContent)).toEqual([
      'Edit',
      'Delete',
      'Archive',
    ]);
    expect(items[1]).toHaveClass('text-destructive');
    expect(items[2]).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Never mind' })).toBeVisible();
    expect(items[0]).toHaveFocus();
  });

  it('closes, then runs the chosen action', () => {
    const { onClose, remove } = setup();
    const order: string[] = [];
    onClose.mockImplementation(() => order.push('close'));
    remove.mockImplementation(() => order.push('remove'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(order).toEqual(['close', 'remove']);
  });

  it('closes on Cancel, Escape and a click outside, not inside', () => {
    const { onClose } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Never mind' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByText('Washer 3'));
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.click(
      document.querySelector('[data-slot="action-menu-backdrop"]') as Element
    );
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('moves between the enabled entries with the arrow keys', async () => {
    setup();
    const user = userEvent.setup();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Never mind' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('button', { name: 'Never mind' })).toHaveFocus();
  });
});

describe('RadioGroup with Radio children', () => {
  const Group = ({
    value,
    onChange,
    disabled,
  }: {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
  }) => (
    <RadioGroup
      label='Select a hairstyle'
      hideLabel
      value={value}
      onChange={onChange}
      disabled={disabled}
      className='grid'
    >
      <Radio value='bob' label='Bob' testID='bob' className='tile'>
        <span>Bob picture</span>
      </Radio>
      <Radio value='afro' label='Afro'>
        <span>Afro picture</span>
      </Radio>
      <Radio value='bun' label='Bun' disabled>
        <span>Bun picture</span>
      </Radio>
    </RadioGroup>
  );

  it('is a fieldset named by its legend, with native radios', () => {
    render(<Group value='afro' onChange={() => {}} />);
    const group = screen.getByRole('group', { name: 'Select a hairstyle' });
    expect(group.tagName).toBe('FIELDSET');
    expect(group).toHaveClass('grid');
    expect(group.querySelector('legend')).toHaveClass('sr-only');
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios.map(r => r.checked)).toEqual([false, true, false]);
    expect(new Set(radios.map(r => r.name)).size).toBe(1);
    expect(screen.getByRole('radio', { name: 'Bob' })).toBe(radios[0]);
    expect(radios[2]).toBeDisabled();
    expect(screen.getByTestId('bob')).toHaveClass('tile');
    expect(screen.getByTestId('bob')).toHaveAttribute(
      'data-state',
      'unchecked'
    );
  });

  it('chooses by a click anywhere on the option', () => {
    const onChange = vi.fn();
    render(<Group value='afro' onChange={onChange} />);
    fireEvent.click(screen.getByText('Bob picture'));
    expect(onChange).toHaveBeenCalledWith('bob');
    fireEvent.click(screen.getByText('Bun picture'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('moves with the arrow keys', async () => {
    const onChange = vi.fn();
    render(<Group value='bob' onChange={onChange} />);
    const user = userEvent.setup();
    screen.getByRole('radio', { name: 'Bob' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith('afro');
  });

  it('does nothing while the group is disabled', () => {
    const onChange = vi.fn();
    render(<Group value='afro' onChange={onChange} disabled />);
    fireEvent.click(screen.getByText('Bob picture'));
    expect(onChange).not.toHaveBeenCalled();
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  });

  it('shows the label when it is not hidden', () => {
    render(
      <RadioGroup label='Plan' value='a' onChange={() => {}}>
        <Radio value='a'>A</Radio>
      </RadioGroup>
    );
    expect(screen.getByText('Plan')).not.toHaveClass('sr-only');
  });

  it('refuses a Radio outside a group', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Radio value='a'>A</Radio>)).toThrow(/RadioGroup/);
    error.mockRestore();
  });
});

describe('element props (second round)', () => {
  it('Box takes more elements, title, data, dynamic style, dir, fixed and aria', () => {
    render(
      <Box
        as='h2'
        testID='b'
        title='Tip'
        dir='rtl'
        fixed
        data={{
          state: 'open',
          index: 2,
          off: false,
          gone: undefined,
          on: true,
        }}
        dynamicStyle={{
          backgroundColor: 'rgb(1, 2, 3)',
          width: '40%',
          height: 12,
        }}
        aria-expanded={false}
        aria-current='step'
        aria-hidden
      >
        x
      </Box>
    );
    const box = screen.getByTestId('b');
    expect(box.tagName).toBe('H2');
    expect(box).toHaveAttribute('title', 'Tip');
    expect(box).toHaveAttribute('dir', 'rtl');
    expect(box).toHaveClass('fixed', 'inset-0');
    expect(box).toHaveAttribute('data-state', 'open');
    expect(box).toHaveAttribute('data-index', '2');
    expect(box).toHaveAttribute('data-on', 'true');
    // A boolean is written out, so "off" differs from "not stated".
    expect(box).toHaveAttribute('data-off', 'false');
    expect(box).not.toHaveAttribute('data-gone');
    expect(box.style.backgroundColor).toBe('rgb(1, 2, 3)');
    expect(box.style.width).toBe('40%');
    expect(box.style.height).toBe('12px');
    expect(box).toHaveAttribute('aria-expanded', 'false');
    expect(box).toHaveAttribute('aria-current', 'step');
    expect(box).toHaveAttribute('aria-hidden', 'true');
  });

  it('Box as a form submits without navigating, and hears keys', () => {
    const onSubmit = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <Box as='form' testID='f' onSubmit={onSubmit} onKeyDown={onKeyDown}>
        <input aria-label='q' />
      </Box>
    );
    const form = screen.getByTestId('f');
    const event = new Event('submit', { bubbles: true, cancelable: true });
    fireEvent(form, event);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    fireEvent.keyDown(screen.getByLabelText('q'), { key: 'Escape' });
    expect(onKeyDown.mock.calls[0][0].key).toBe('Escape');
  });

  it('Box reports its size', () => {
    const observed: Element[] = [];
    let notify: (() => void) | undefined;
    class FakeObserver {
      constructor(callback: () => void) {
        notify = callback;
      }
      observe(el: Element) {
        observed.push(el);
      }
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', FakeObserver);
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 120, height: 40 } as DOMRect);
    const onResize = vi.fn();
    const { unmount } = render(
      <Box testID='m' onResize={onResize}>
        x
      </Box>
    );
    expect(onResize).toHaveBeenLastCalledWith({ width: 120, height: 40 });
    expect(observed).toEqual([screen.getByTestId('m')]);
    rect.mockReturnValue({ width: 300, height: 40 } as DOMRect);
    notify?.();
    expect(onResize).toHaveBeenLastCalledWith({ width: 300, height: 40 });
    unmount();
    rect.mockRestore();
    vi.unstubAllGlobals();
  });

  it('Text takes heading elements, ids, data, dir and dynamic style', () => {
    render(
      <>
        <Text
          as='h3'
          testID='t'
          id='title'
          title='Tip'
          dir='rtl'
          data={{ kind: 'scene' }}
          dynamicStyle={{ color: 'rgb(9, 9, 9)', fontSize: 20 }}
        >
          Title
        </Text>
        <Text as='label' htmlFor='field' testID='l'>
          Name
        </Text>
        <Text as='del' aria-hidden testID='d'>
          old
        </Text>
      </>
    );
    const text = screen.getByTestId('t');
    expect(text.tagName).toBe('H3');
    expect(text).toHaveAttribute('id', 'title');
    expect(text).toHaveAttribute('title', 'Tip');
    expect(text).toHaveAttribute('dir', 'rtl');
    expect(text).toHaveAttribute('data-kind', 'scene');
    expect(text.style.color).toBe('rgb(9, 9, 9)');
    expect(text.style.fontSize).toBe('20px');
    expect(screen.getByTestId('l')).toHaveAttribute('for', 'field');
    expect(screen.getByTestId('d').tagName).toBe('DEL');
    expect(screen.getByTestId('d')).toHaveAttribute('aria-hidden', 'true');
  });

  it('Text is an inline link with href, and a pressable link with onClick', () => {
    const onClick = vi.fn();
    render(
      <Text>
        See{' '}
        <Text as='span' href='/docs' target='_blank'>
          the docs
        </Text>{' '}
        or{' '}
        <Text as='span' onClick={onClick}>
          try it
        </Text>
      </Text>
    );
    const anchor = screen.getByRole('link', { name: 'the docs' });
    expect(anchor.tagName).toBe('A');
    expect(anchor).toHaveAttribute('href', '/docs');
    expect(anchor).toHaveAttribute('rel', 'noopener noreferrer');
    const action = screen.getByRole('link', { name: 'try it' });
    expect(action.tagName).toBe('SPAN');
    expect(action).toHaveAttribute('tabindex', '0');
    fireEvent.click(action);
    fireEvent.keyDown(action, { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('plain Text is unchanged', () => {
    const { container } = render(<Text>plain</Text>);
    const p = container.firstElementChild as HTMLElement;
    expect(p.tagName).toBe('P');
    expect(p).not.toHaveAttribute('tabindex');
    expect(p).not.toHaveAttribute('role');
    expect(p).not.toHaveAttribute('style');
  });

  it('Pressable keeps focus, submits, and says what it opens', () => {
    render(
      <Pressable
        testID='p'
        keepFocus
        type='submit'
        aria-expanded
        aria-haspopup='menu'
        aria-controls='menu-1'
        data={{ tool: 'bold' }}
        dynamicStyle={{ opacity: 0.4 }}
      >
        B
      </Pressable>
    );
    const el = screen.getByTestId('p');
    expect(el).toHaveAttribute('type', 'submit');
    expect(el).toHaveAttribute('aria-expanded', 'true');
    expect(el).toHaveAttribute('aria-haspopup', 'menu');
    expect(el).toHaveAttribute('aria-controls', 'menu-1');
    expect(el).toHaveAttribute('data-tool', 'bold');
    expect(el.style.opacity).toBe('0.4');
    expect(fireEvent.mouseDown(el)).toBe(false);
  });

  it('Pressable is type button and lets the mouse down through by default', () => {
    render(<Pressable testID='p'>B</Pressable>);
    const el = screen.getByTestId('p');
    expect(el).toHaveAttribute('type', 'button');
    expect(fireEvent.mouseDown(el)).toBe(true);
  });

  it('Button keeps focus and takes data and aria-haspopup', () => {
    const onMouseDown = vi.fn();
    render(
      <Button
        testID='b'
        keepFocus
        onMouseDown={onMouseDown}
        aria-haspopup='dialog'
        data={{ tool: 'italic' }}
      >
        I
      </Button>
    );
    const el = screen.getByTestId('b');
    expect(el).toHaveAttribute('data-tool', 'italic');
    expect(el).toHaveAttribute('aria-haspopup', 'dialog');
    expect(fireEvent.mouseDown(el)).toBe(false);
    expect(onMouseDown).toHaveBeenCalledTimes(1);
  });

  it('Input and TextArea take test ids, data, required, spellCheck and keys', () => {
    const onBlur = vi.fn();
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <>
        <Input
          testID='i'
          data={{ field: 'title' }}
          required
          spellCheck={false}
        />
        <TextArea
          testID='a'
          data={{ field: 'body' }}
          name='body'
          required
          spellCheck={false}
          value=''
          onChange={() => {}}
          onBlur={onBlur}
          onFocus={onFocus}
          onKeyDown={onKeyDown}
        />
      </>
    );
    const input = screen.getByTestId('i');
    expect(input.tagName).toBe('INPUT');
    expect(input).toHaveAttribute('data-field', 'title');
    expect(input).toBeRequired();
    expect(input).toHaveAttribute('spellcheck', 'false');
    const area = screen.getByTestId('a');
    expect(area.tagName).toBe('TEXTAREA');
    expect(area).toHaveAttribute('data-field', 'body');
    expect(area).toHaveAttribute('name', 'body');
    expect(area).toBeRequired();
    fireEvent.focus(area);
    fireEvent.keyDown(area, { key: 'Enter' });
    fireEvent.blur(area);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onKeyDown.mock.calls[0][0].key).toBe('Enter');
  });

  it('Checkbox takes a name, title, test id and data', () => {
    render(
      <Checkbox
        aria-label='Done'
        title='Mark done'
        testID='c'
        data={{ row: 3 }}
      />
    );
    const box = screen.getByRole('checkbox', { name: 'Done' });
    expect(screen.getByTestId('c')).toBe(box);
    expect(box).toHaveAttribute('data-row', '3');
    expect(box.closest('label')).toHaveAttribute('title', 'Mark done');
  });

  it('SelectTrigger takes a test id and data', () => {
    render(
      <Select>
        <SelectTrigger testID='s' data={{ field: 'genre' }}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='a' testID='opt' title='Option A'>
            A
          </SelectItem>
        </SelectContent>
      </Select>
    );
    const trigger = screen.getByTestId('s');
    expect(trigger).toHaveAttribute('role', 'combobox');
    expect(trigger).toHaveAttribute('data-field', 'genre');
  });

  it('Image takes a test id and title', () => {
    render(<Image src='/a.png' alt='a' testID='img' title='Poster' />);
    const box = screen.getByTestId('img');
    expect(box).toHaveAttribute('title', 'Poster');
    expect(box.querySelector('img')).toHaveAttribute('alt', 'a');
  });
});

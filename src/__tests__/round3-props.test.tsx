/**
 * The third round of props shared with React Native (the twins are in
 * `@sudobility/components-rn`, same names): what the web does with each.
 */
import React, { createRef, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { Box } from '../ui/box';
import { Text } from '../ui/text';
import { Pressable } from '../ui/pressable';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { TextArea } from '../ui/text-area';
import { Checkbox } from '../ui/checkbox';
import { ScrollArea } from '../ui/scroll-area';
import { ActionMenu } from '../ui/action-menu';
import { Image } from '../media/image';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  dataAttributes,
  dynamicCss,
  type ElementHandle,
  type InputHandle,
} from '../lib/element-props';
import { OutsidePressBox, useOutsidePress } from '../lib/outside-press';

const rect = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
  }) as DOMRect;

describe('element props (third round)', () => {
  it('writes a false data value out and leaves undefined out', () => {
    expect(
      dataAttributes({ allowed: false, on: true, gone: undefined, n: 0 })
    ).toEqual({ 'data-allowed': 'false', 'data-on': 'true', 'data-n': '0' });
  });

  it('states fonts, decoration, line height, edge colours and position', () => {
    expect(
      dynamicCss({
        fontFamily: 'Courier Prime',
        fontWeight: 700,
        fontStyle: 'italic',
        textDecorationLine: 'underline line-through',
        textDecorationStyle: 'dotted',
        lineHeight: '0.2in',
        borderLeftColor: 'rgb(1, 2, 3)',
        borderTopColor: 'rgb(4, 5, 6)',
        borderRightColor: 'rgb(7, 8, 9)',
        borderBottomColor: 'rgb(9, 9, 9)',
        position: 'absolute',
      })
    ).toEqual({
      fontFamily: 'Courier Prime',
      fontWeight: 700,
      fontStyle: 'italic',
      textDecorationLine: 'underline line-through',
      textDecorationStyle: 'dotted',
      lineHeight: '0.2in',
      borderLeftColor: 'rgb(1, 2, 3)',
      borderTopColor: 'rgb(4, 5, 6)',
      borderRightColor: 'rgb(7, 8, 9)',
      borderBottomColor: 'rgb(9, 9, 9)',
      position: 'absolute',
    });
    // A number stays pixels, not a multiplier.
    expect(dynamicCss({ lineHeight: 18 })).toEqual({ lineHeight: '18px' });
    render(
      <Text
        testID='run'
        dynamicStyle={{
          fontFamily: 'Courier Prime',
          fontWeight: 'bold',
          textDecorationLine: 'underline',
          lineHeight: '0.2in',
        }}
      >
        x
      </Text>
    );
    const run = screen.getByTestId('run');
    expect(run.style.fontFamily).toContain('Courier Prime');
    expect(run.style.fontWeight).toBe('bold');
    expect(run.style.textDecorationLine).toBe('underline');
    expect(run.style.lineHeight).toBe('0.2in');
  });
});

describe('Box (third round)', () => {
  it('hands out a handle that focuses, scrolls into view and measures', async () => {
    const handle = createRef<ElementHandle>();
    render(
      <Box handle={handle} tabIndex={-1} testID='b'>
        x
      </Box>
    );
    const box = screen.getByTestId('b');
    expect(box).toHaveAttribute('tabindex', '-1');
    act(() => handle.current?.focus());
    expect(document.activeElement).toBe(box);
    act(() => handle.current?.blur());
    expect(document.activeElement).not.toBe(box);
    const scrollIntoView = vi.fn();
    box.scrollIntoView = scrollIntoView;
    handle.current?.scrollIntoView();
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    box.getBoundingClientRect = () => rect(5, 6, 70, 80);
    expect(await handle.current?.measure()).toEqual({
      x: 5,
      y: 6,
      width: 70,
      height: 80,
    });
  });

  it('gives a handle after unmount nothing to measure', async () => {
    const handle = createRef<ElementHandle>();
    const held: { current: ElementHandle | null } = { current: null };
    const { unmount } = render(<Box handle={handle}>x</Box>);
    held.current = handle.current;
    unmount();
    expect(await held.current?.measure()).toBeNull();
  });

  it('takes a callback ref as its handle', () => {
    const seen = vi.fn();
    render(<Box handle={seen}>x</Box>);
    expect(seen).toHaveBeenCalledWith(
      expect.objectContaining({ focus: expect.any(Function) })
    );
  });

  it('is the ref useOutsidePress takes', () => {
    const outside = vi.fn();
    const Menu = () => {
      const handle = useRef<ElementHandle>(null);
      useOutsidePress(handle, outside);
      return (
        <div>
          <Box handle={handle} testID='in'>
            <span data-testid='deep'>deep</span>
          </Box>
          <span data-testid='out'>out</span>
        </div>
      );
    };
    render(<Menu />);
    fireEvent.pointerDown(screen.getByTestId('deep'));
    fireEvent.pointerDown(screen.getByTestId('in'));
    expect(outside).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByTestId('out'));
    expect(outside).toHaveBeenCalledTimes(1);
  });

  it('renders strong, em, code, pre and small, and the search and listbox roles', () => {
    render(
      <>
        <Box as='strong' testID='strong'>
          a
        </Box>
        <Box as='em' testID='em'>
          a
        </Box>
        <Box as='code' testID='code'>
          a
        </Box>
        <Box as='pre' testID='pre'>
          a
        </Box>
        <Box as='small' testID='small'>
          a
        </Box>
        <Box role='search' testID='search'>
          a
        </Box>
        <Box role='listbox' testID='listbox'>
          <Box role='option' aria-selected testID='option'>
            a
          </Box>
        </Box>
      </>
    );
    for (const tag of ['strong', 'em', 'code', 'pre', 'small']) {
      expect(screen.getByTestId(tag).tagName).toBe(tag.toUpperCase());
    }
    expect(screen.getByRole('search')).toBe(screen.getByTestId('search'));
    expect(screen.getByRole('listbox')).toBe(screen.getByTestId('listbox'));
    expect(screen.getByRole('option')).toHaveAttribute('aria-selected', 'true');
  });

  it('reports a press as a point in the box, after onClick', () => {
    const calls: string[] = [];
    const onPressAt = vi.fn(() => calls.push('at'));
    const onClick = vi.fn(() => calls.push('click'));
    render(
      <Box testID='b' onClick={onClick} onPressAt={onPressAt}>
        <span data-testid='child'>c</span>
      </Box>
    );
    const box = screen.getByTestId('b');
    box.getBoundingClientRect = () => rect(10, 20, 300, 40);
    fireEvent.click(box, { clientX: 110, clientY: 35 });
    expect(onPressAt).toHaveBeenLastCalledWith({
      x: 100,
      y: 15,
      width: 300,
      height: 40,
      clientX: 110,
      clientY: 35,
      self: true,
    });
    expect(calls).toEqual(['click', 'at']);
    fireEvent.click(screen.getByTestId('child'), { clientX: 12, clientY: 21 });
    expect(onPressAt).toHaveBeenLastCalledWith(
      expect.objectContaining({ x: 2, y: 1, self: false })
    );
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('reports onPressAt without an onClick', () => {
    const onPressAt = vi.fn();
    render(
      <Box testID='b' onPressAt={onPressAt}>
        x
      </Box>
    );
    fireEvent.click(screen.getByTestId('b'), { clientX: 3, clientY: 4 });
    expect(onPressAt).toHaveBeenCalledWith(
      expect.objectContaining({ clientX: 3, clientY: 4, self: true })
    );
  });

  it('reports the pointer entering and leaving', () => {
    const onHoverChange = vi.fn();
    render(
      <Box testID='b' onHoverChange={onHoverChange}>
        x
      </Box>
    );
    fireEvent.mouseEnter(screen.getByTestId('b'));
    expect(onHoverChange).toHaveBeenLastCalledWith(true);
    fireEvent.mouseLeave(screen.getByTestId('b'));
    expect(onHoverChange).toHaveBeenLastCalledWith(false);
  });

  it('still reports its size with a handle', () => {
    const onResize = vi.fn();
    render(
      <Box onResize={onResize} handle={createRef<ElementHandle>()}>
        x
      </Box>
    );
    expect(onResize).toHaveBeenCalledWith({ width: 0, height: 0 });
  });
});

describe('Text bare', () => {
  it('has no size, weight or colour classes of its own', () => {
    render(
      <>
        <Text testID='styled'>a</Text>
        <Text bare as='span' testID='bare' className='wui-run'>
          a
        </Text>
      </>
    );
    expect(screen.getByTestId('styled').className).toContain('text-foreground');
    expect(screen.getByTestId('bare').className).toBe('wui-run');
  });

  it('keeps what is stated', () => {
    render(
      <Text bare as='span' testID='bare' size='sm' weight='bold' color='muted'>
        a
      </Text>
    );
    const classes = screen.getByTestId('bare').className.split(/\s+/);
    expect(classes).toContain('text-sm');
    expect(classes).toContain('text-muted-foreground');
    expect(classes.some(c => c.startsWith('font-'))).toBe(true);
    expect(classes).not.toContain('text-foreground');
  });

  it('keeps alignment, truncation and the link behaviour', () => {
    const onClick = vi.fn();
    render(
      <Text bare testID='bare' truncate onClick={onClick}>
        a
      </Text>
    );
    const text = screen.getByTestId('bare');
    expect(text).toHaveClass('truncate', 'cursor-pointer');
    fireEvent.click(text);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('Pressable (third round)', () => {
  it('reports hover and a double click, and ignores hitSlop', () => {
    const onHoverChange = vi.fn();
    const onDoubleClick = vi.fn();
    render(
      <Pressable
        testID='p'
        hitSlop={8}
        onHoverChange={onHoverChange}
        onDoubleClick={onDoubleClick}
      >
        x
      </Pressable>
    );
    const p = screen.getByTestId('p');
    expect(p).not.toHaveAttribute('hitslop');
    expect(p).not.toHaveAttribute('hitSlop');
    fireEvent.mouseEnter(p);
    expect(onHoverChange).toHaveBeenLastCalledWith(true);
    fireEvent.mouseLeave(p);
    expect(onHoverChange).toHaveBeenLastCalledWith(false);
    fireEvent.doubleClick(p);
    expect(onDoubleClick).toHaveBeenCalledWith();
  });

  it('dims a disabled one unless told not to', () => {
    render(
      <>
        <Pressable testID='dim' disabled>
          x
        </Pressable>
        <Pressable testID='plain' disabled dimDisabled={false}>
          x
        </Pressable>
        <Pressable testID='link' href='/a' disabled dimDisabled={false}>
          x
        </Pressable>
      </>
    );
    expect(screen.getByTestId('dim')).toHaveClass(
      'opacity-50',
      'cursor-not-allowed'
    );
    expect(screen.getByTestId('plain')).toHaveClass('cursor-not-allowed');
    expect(screen.getByTestId('plain')).not.toHaveClass('opacity-50');
    expect(screen.getByTestId('link')).not.toHaveClass('opacity-50');
  });

  it('reports hover on a link too', () => {
    const onHoverChange = vi.fn();
    render(
      <Pressable testID='p' href='/a' onHoverChange={onHoverChange}>
        x
      </Pressable>
    );
    fireEvent.mouseEnter(screen.getByTestId('p'));
    expect(onHoverChange).toHaveBeenCalledWith(true);
  });
});

describe('Button download', () => {
  it('saves under a file name, or the link’s own', () => {
    render(
      <>
        <Button href='/a.pdf' download='report.pdf' testID='named'>
          a
        </Button>
        <Button href='/a.pdf' download testID='plain'>
          a
        </Button>
        <Button href='/a.pdf' testID='none'>
          a
        </Button>
      </>
    );
    expect(screen.getByTestId('named')).toHaveAttribute(
      'download',
      'report.pdf'
    );
    expect(screen.getByTestId('plain')).toHaveAttribute('download', '');
    expect(screen.getByTestId('none')).not.toHaveAttribute('download');
  });
});

describe('Input (third round)', () => {
  it('hands out a handle beside its ref', () => {
    const ref = createRef<HTMLInputElement>();
    const handle = createRef<InputHandle>();
    render(
      <Input
        ref={ref}
        handle={handle}
        testID='i'
        defaultValue='hello'
        step='any'
        aria-invalid
        title='Tip'
      />
    );
    const input = screen.getByTestId('i') as HTMLInputElement;
    expect(ref.current).toBe(input);
    expect(input).toHaveAttribute('step', 'any');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('title', 'Tip');
    act(() => handle.current?.focus());
    expect(document.activeElement).toBe(input);
    input.setSelectionRange(0, 0);
    act(() => handle.current?.blur());
    expect(document.activeElement).not.toBe(input);
    act(() => handle.current?.select());
    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 5]);
  });

  it('selects its text on focus, and still calls onFocus', () => {
    const onFocus = vi.fn();
    render(
      <Input testID='i' defaultValue='hello' selectOnFocus onFocus={onFocus} />
    );
    const input = screen.getByTestId('i') as HTMLInputElement;
    input.setSelectionRange(2, 2);
    fireEvent.focus(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 5]);
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it('has no look of its own when unstyled', () => {
    render(
      <>
        <Input testID='styled' />
        <Input testID='bare' unstyled className='wui-field' />
        <Input testID='none' unstyled />
      </>
    );
    expect(screen.getByTestId('styled').className).not.toBe('');
    expect(screen.getByTestId('bare').className).toBe('wui-field');
    expect(screen.getByTestId('none').className).toBe('');
  });

  it('keeps a click and a double click from the row around it', () => {
    const row = vi.fn();
    const rowDouble = vi.fn();
    const onClick = vi.fn();
    const onDoubleClick = vi.fn();
    render(
      <div onClick={row} onDoubleClick={rowDouble}>
        <Input
          testID='stops'
          stopPressPropagation
          onClick={onClick}
          onDoubleClick={onDoubleClick}
        />
        <Input testID='passes' onDoubleClick={onDoubleClick} />
      </div>
    );
    fireEvent.click(screen.getByTestId('stops'));
    fireEvent.doubleClick(screen.getByTestId('stops'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onDoubleClick).toHaveBeenCalledTimes(1);
    expect(onDoubleClick).toHaveBeenCalledWith();
    expect(row).not.toHaveBeenCalled();
    expect(rowDouble).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('passes'));
    fireEvent.doubleClick(screen.getByTestId('passes'));
    expect(row).toHaveBeenCalledTimes(1);
    expect(rowDouble).toHaveBeenCalledTimes(1);
    expect(onDoubleClick).toHaveBeenCalledTimes(2);
  });
});

describe('TextArea (third round)', () => {
  it('is the bare textarea when unstyled', () => {
    const { container } = render(
      <TextArea
        value='hello'
        onChange={vi.fn()}
        unstyled
        className='wui-field'
        testID='t'
        title='Tip'
        enterKeyHint='done'
        rows={3}
        maxLength={10}
      />
    );
    const textarea = screen.getByTestId('t');
    expect(container.firstElementChild).toBe(textarea);
    expect(container.childElementCount).toBe(1);
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea.className).toBe('wui-field');
    expect(textarea).toHaveAttribute('title', 'Tip');
    expect(textarea).toHaveAttribute('enterkeyhint', 'done');
    expect(textarea).toHaveAttribute('rows', '3');
  });

  it('keeps its wrapper and count when styled', () => {
    const { container } = render(
      <TextArea
        value='hello'
        onChange={vi.fn()}
        className='outer'
        showCount
        testID='t'
      />
    );
    expect(container.firstElementChild?.tagName).toBe('DIV');
    expect(container.firstElementChild).toHaveClass('outer');
    expect(screen.getByTestId('t')).not.toHaveClass('outer');
    expect(screen.getByText('5')).toBeTruthy();
  });

  it('takes focus at mount, selects on focus and through its handle', () => {
    const handle = createRef<InputHandle>();
    const onFocus = vi.fn();
    render(
      <TextArea
        value='hello'
        onChange={vi.fn()}
        autoFocus
        selectOnFocus
        onFocus={onFocus}
        handle={handle}
        testID='t'
      />
    );
    const textarea = screen.getByTestId('t') as HTMLTextAreaElement;
    expect(document.activeElement).toBe(textarea);
    textarea.setSelectionRange(1, 1);
    fireEvent.focus(textarea);
    expect([textarea.selectionStart, textarea.selectionEnd]).toEqual([0, 5]);
    expect(onFocus).toHaveBeenCalledWith();
    act(() => handle.current?.blur());
    expect(document.activeElement).not.toBe(textarea);
    textarea.setSelectionRange(1, 1);
    act(() => handle.current?.select());
    expect(document.activeElement).toBe(textarea);
    expect([textarea.selectionStart, textarea.selectionEnd]).toEqual([0, 5]);
    act(() => handle.current?.blur());
    act(() => handle.current?.focus());
    expect(document.activeElement).toBe(textarea);
  });

  it('keeps a click and a double click from the card around it', () => {
    const card = vi.fn();
    render(
      <div onClick={card} onDoubleClick={card}>
        <TextArea
          value=''
          onChange={vi.fn()}
          stopPressPropagation
          testID='stops'
        />
        <TextArea value='' onChange={vi.fn()} testID='passes' />
      </div>
    );
    fireEvent.click(screen.getByTestId('stops'));
    fireEvent.doubleClick(screen.getByTestId('stops'));
    expect(card).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('passes'));
    expect(card).toHaveBeenCalledTimes(1);
  });

  it('still reports changes and keys when unstyled', () => {
    const onChange = vi.fn();
    const onKeyDown = vi.fn();
    const onBlur = vi.fn();
    render(
      <TextArea
        value='a'
        onChange={onChange}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        unstyled
        testID='t'
      />
    );
    const textarea = screen.getByTestId('t');
    fireEvent.change(textarea, { target: { value: 'ab' } });
    expect(onChange).toHaveBeenCalledWith('ab');
    fireEvent.keyDown(textarea, { key: 'Escape' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    fireEvent.blur(textarea);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe('Checkbox native', () => {
  it('is the browser’s check box carrying the test id, in a label row', () => {
    const onChange = vi.fn();
    render(
      <Checkbox
        native
        checked={false}
        onChange={onChange}
        label='More'
        testID='more'
        title='Tip'
        className='pl-6'
        data={{ kind: 'x' }}
      />
    );
    const input = screen.getByTestId('more') as HTMLInputElement;
    expect(input.tagName).toBe('INPUT');
    expect(input.type).toBe('checkbox');
    // Visible, so a browser test can check it.
    expect(input).not.toHaveClass('sr-only');
    expect(input).not.toHaveClass('pl-6');
    expect(input).toHaveAttribute('title', 'Tip');
    expect(input).toHaveAttribute('data-kind', 'x');
    const row = input.parentElement as HTMLElement;
    expect(row.tagName).toBe('LABEL');
    expect(row).toHaveClass('pl-6', 'flex', 'flex-row');
    expect(row.textContent).toBe('More');
    fireEvent.click(input);
    expect(onChange).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByText('More'));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('is the bare input without a label, with the classes on it', () => {
    const { container } = render(
      <Checkbox
        native
        defaultChecked
        aria-label='Pick'
        testID='c'
        className='mt-1'
        indeterminate
        name='n'
        value='v'
        id='cid'
        required
      />
    );
    const input = screen.getByTestId('c') as HTMLInputElement;
    expect(container.firstElementChild).toBe(input);
    expect(input).toHaveClass('mt-1');
    expect(input).toHaveAttribute('aria-label', 'Pick');
    expect(input.indeterminate).toBe(true);
    expect(input.checked).toBe(true);
    expect(input).toHaveAttribute('name', 'n');
    expect(input).toHaveAttribute('value', 'v');
    expect(input).toHaveAttribute('id', 'cid');
    expect(input.required).toBe(true);
    // Uncontrolled: it toggles by itself.
    fireEvent.click(input);
    expect(input.checked).toBe(false);
  });

  it('follows a controlled value and refuses a press when disabled', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Checkbox native checked={false} onChange={onChange} testID='c' />
    );
    const input = screen.getByTestId('c') as HTMLInputElement;
    expect(input.checked).toBe(false);
    rerender(<Checkbox native checked onChange={onChange} testID='c' />);
    expect(input.checked).toBe(true);
    rerender(
      <Checkbox
        native
        checked
        disabled
        label='Off'
        onChange={onChange}
        testID='c'
      />
    );
    const disabled = screen.getByTestId('c') as HTMLInputElement;
    expect(disabled.disabled).toBe(true);
    expect(disabled.parentElement).toHaveClass('opacity-50');
  });

  it('keeps the drawn check box without it', () => {
    render(<Checkbox label='Drawn' testID='c' />);
    expect(screen.getByTestId('c')).toHaveClass('sr-only');
  });
});

describe('Select parts (third round)', () => {
  const Menu = (props: {
    onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
    onCloseAutoFocus?: (event: { preventDefault(): void }) => void;
    onValueChange?: (value: string) => void;
  }) => (
    <>
      <button data-testid='elsewhere'>elsewhere</button>
      <Select onValueChange={props.onValueChange}>
        <SelectTrigger
          testID='trigger'
          aria-invalid
          onKeyDown={props.onKeyDown}
        >
          <SelectValue placeholder='Choose' />
        </SelectTrigger>
        <SelectContent onCloseAutoFocus={props.onCloseAutoFocus}>
          <SelectItem value='a'>Alpha</SelectItem>
          <SelectItem value='b'>Beta</SelectItem>
        </SelectContent>
      </Select>
    </>
  );

  it('marks the trigger invalid and hears its keys', () => {
    const onKeyDown = vi.fn();
    render(<Menu onKeyDown={onKeyDown} />);
    const trigger = screen.getByTestId('trigger');
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    fireEvent.keyDown(trigger, { key: 'x' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onKeyDown.mock.calls[0][0].key).toBe('x');
  });

  it('lets a trigger key handler keep the menu shut', () => {
    render(<Menu onKeyDown={event => event.preventDefault()} />);
    const trigger = screen.getByTestId('trigger');
    act(() => trigger.focus());
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('asks before focus goes back to the trigger on close', async () => {
    const onValueChange = vi.fn();
    const onCloseAutoFocus = vi.fn((event: { preventDefault(): void }) => {
      event.preventDefault();
      screen.getByTestId('elsewhere').focus();
    });
    render(
      <Menu onCloseAutoFocus={onCloseAutoFocus} onValueChange={onValueChange} />
    );
    const trigger = screen.getByTestId('trigger');
    act(() => trigger.focus());
    fireEvent.keyDown(trigger, { key: 'Enter' });
    const option = screen
      .getAllByRole('option')
      .find(o => o.textContent === 'Beta') as HTMLElement;
    fireEvent.click(option);
    expect(onValueChange).toHaveBeenCalledWith('b');
    // The dropdown hands focus back a moment after it closes.
    await waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1));
    expect(document.activeElement).toBe(screen.getByTestId('elsewhere'));
  });
});

describe('ScrollArea testID', () => {
  it('is on the scrolling box', () => {
    render(
      <ScrollArea testID='area' className='h-10'>
        <p>x</p>
      </ScrollArea>
    );
    expect(screen.getByTestId('area')).toHaveClass('h-10', 'overflow-y-auto');
  });
});

describe('ActionMenu at a point', () => {
  const items = [
    { label: 'Edit', onClick: vi.fn(), testID: 'menu-edit' },
    { label: 'Delete', onClick: vi.fn(), destructive: true },
  ];

  it('opens at the anchor, undimmed and without a Cancel entry', () => {
    render(
      <ActionMenu
        open
        onClose={vi.fn()}
        items={items}
        anchor={{ x: 40, y: 60 }}
        testID='menu'
      />
    );
    const panel = screen.getByTestId('menu');
    expect(panel).toHaveAttribute('role', 'menu');
    expect(panel.style.left).toBe('40px');
    expect(panel.style.top).toBe('60px');
    expect(panel).toHaveClass('absolute');
    const backdrop = panel.parentElement as HTMLElement;
    expect(backdrop.className).toBe('fixed inset-0');
    expect(screen.getByTestId('menu-edit').textContent).toBe('Edit');
    expect(screen.queryByText('Cancel')).toBeNull();
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
  });

  it('is kept inside the window', () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      return this.getAttribute('role') === 'menu'
        ? rect(0, 0, 200, 100)
        : original.call(this);
    };
    try {
      render(
        <ActionMenu
          open
          onClose={vi.fn()}
          items={items}
          anchor={{ x: width - 10, y: height - 10 }}
          testID='menu'
        />
      );
      const panel = screen.getByTestId('menu');
      expect(panel.style.left).toBe(`${width - 200 - 8}px`);
      expect(panel.style.top).toBe(`${height - 100 - 8}px`);
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
  });

  it('shows a Cancel entry when given its label', () => {
    render(
      <ActionMenu
        open
        onClose={vi.fn()}
        items={items}
        anchor={{ x: 1, y: 2 }}
        cancelLabel='Never mind'
      />
    );
    expect(screen.getByText('Never mind')).toBeTruthy();
  });

  it('closes on a click or a right click outside, and runs an action', () => {
    const onClose = vi.fn();
    const onClick = vi.fn();
    render(
      <ActionMenu
        open
        onClose={onClose}
        items={[{ label: 'Go', onClick, testID: 'go' }]}
        anchor={{ x: 1, y: 2 }}
        testID='menu'
      />
    );
    const backdrop = screen.getByTestId('menu').parentElement as HTMLElement;
    // fireEvent returns false when the default (the browser's menu) was
    // prevented.
    expect(fireEvent.contextMenu(backdrop)).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
    // A right click on the menu itself is left alone.
    expect(fireEvent.contextMenu(screen.getByTestId('go'))).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByTestId('go'));
    expect(onClose).toHaveBeenCalledTimes(3);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('stays the centred, dimmed menu with Cancel without an anchor', () => {
    render(<ActionMenu open onClose={vi.fn()} items={items} testID='menu' />);
    const panel = screen.getByTestId('menu');
    expect(panel.style.left).toBe('');
    expect((panel.parentElement as HTMLElement).className).toContain(
      'bg-black/50'
    );
    expect(screen.getByText('Cancel')).toBeTruthy();
  });
});

describe('Image fadeDuration', () => {
  it('is accepted and changes nothing on the web', () => {
    render(<Image src='/a.png' alt='A' fadeDuration={0} testID='img' />);
    const img = screen.getByAltText('A');
    expect(img).not.toHaveAttribute('fadeduration');
    expect(img).not.toHaveAttribute('fadeDuration');
    expect(screen.getByTestId('img')).not.toHaveAttribute('fadeduration');
  });
});

describe('OutsidePressBox', () => {
  const setup = (
    props: Partial<React.ComponentProps<typeof OutsidePressBox>> = {}
  ) => {
    const onOutsidePress = vi.fn();
    render(
      <div>
        <OutsidePressBox
          onOutsidePress={onOutsidePress}
          className='menu'
          testID='box'
          {...props}
        >
          <span data-testid='deep'>deep</span>
        </OutsidePressBox>
        <span data-testid='out'>out</span>
      </div>
    );
    return onOutsidePress;
  };

  it('is a box that reports a pointerdown outside itself', () => {
    const onOutsidePress = setup();
    expect(screen.getByTestId('box')).toHaveClass('menu');
    fireEvent.pointerDown(screen.getByTestId('deep'));
    fireEvent.pointerDown(screen.getByTestId('box'));
    expect(onOutsidePress).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByTestId('out'));
    expect(onOutsidePress).toHaveBeenCalledTimes(1);
    // Not a mouse event by default.
    fireEvent.mouseDown(screen.getByTestId('out'));
    expect(onOutsidePress).toHaveBeenCalledTimes(1);
  });

  it('does not listen when not enabled', () => {
    const onOutsidePress = setup({ enabled: false });
    fireEvent.pointerDown(screen.getByTestId('out'));
    expect(onOutsidePress).not.toHaveBeenCalled();
  });

  it('listens for mousedown when asked, and ignores nativeLayer', () => {
    const onOutsidePress = setup({
      pressEvent: 'mousedown',
      nativeLayer: false,
    });
    fireEvent.pointerDown(screen.getByTestId('out'));
    expect(onOutsidePress).not.toHaveBeenCalled();
    fireEvent.mouseDown(screen.getByTestId('deep'));
    expect(onOutsidePress).not.toHaveBeenCalled();
    fireEvent.mouseDown(screen.getByTestId('out'));
    expect(onOutsidePress).toHaveBeenCalledTimes(1);
  });

  it('calls the latest handler and stops listening when unmounted', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender, unmount } = render(
      <OutsidePressBox onOutsidePress={first}>x</OutsidePressBox>
    );
    rerender(<OutsidePressBox onOutsidePress={second}>x</OutsidePressBox>);
    fireEvent.pointerDown(document.body);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    unmount();
    fireEvent.pointerDown(document.body);
    expect(second).toHaveBeenCalledTimes(1);
  });
});

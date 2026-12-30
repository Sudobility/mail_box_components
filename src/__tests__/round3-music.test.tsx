/**
 * The third round's additions asked for by the music library (the twins
 * are in `@sudobility/components-rn`, same names): what the web does with
 * each.
 */
import React, { createRef, useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Box } from '../ui/box';
import { Pressable } from '../ui/pressable';
import { Spinner } from '../ui/spinner';
import { Switch } from '../ui/switch';
import { ActionMenu } from '../ui/action-menu';
import { ScrollArea } from '../ui/scroll-area';
import { Reveal } from '../ui/reveal';
import { NativeSelect } from '../ui/native-select';
import { Input } from '../ui/input';
import { Svg, SvgEllipse, SvgPath, SvgText } from '../ui/svg';
import {
  dynamicCss,
  type ElementHandle,
  type ScrollAreaHandle,
} from '../lib/element-props';
import * as root from '../index';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('dynamicCss: transform and shadow', () => {
  it('builds one transform from the shift, scale and turn', () => {
    expect(dynamicCss({ translateY: 3 })).toMatchObject({
      transform: 'translate(0px, 3px)',
    });
    expect(
      dynamicCss({ translateX: 4, translateY: -2, scale: 1.5, rotate: 90 })
    ).toMatchObject({
      transform: 'translate(4px, -2px) scale(1.5) rotate(90deg)',
    });
    expect(dynamicCss({ scale: 2 })).toMatchObject({ transform: 'scale(2)' });
    expect(dynamicCss({ rotate: -45 })).toMatchObject({
      transform: 'rotate(-45deg)',
    });
  });

  it('has no transform without one of them, and passes the shadow on', () => {
    expect(dynamicCss({ opacity: 0.5 })).not.toHaveProperty('transform');
    expect(dynamicCss({ boxShadow: '0 1px 2px black' })).toMatchObject({
      boxShadow: '0 1px 2px black',
    });
  });
});

describe('Pressable: busy, description, cancel, capture, div', () => {
  it('says busy and its description, and ignores ripple', () => {
    render(
      <Pressable testID='p' aria-busy aria-description='Starts playback' ripple>
        Play
      </Pressable>
    );
    const el = screen.getByTestId('p');
    expect(el.tagName).toBe('BUTTON');
    expect(el).toHaveAttribute('aria-busy', 'true');
    expect(el).toHaveAttribute('aria-description', 'Starts playback');
    expect(el).not.toHaveAttribute('ripple');
    expect(el).not.toHaveAttribute('aria-ripple');
  });

  it('reports a cancelled pointer, with the modifier keys alone', () => {
    const onPointerCancel = vi.fn();
    const onPointerUp = vi.fn();
    render(
      <Pressable
        testID='p'
        onPointerCancel={onPointerCancel}
        onPointerUp={onPointerUp}
      />
    );
    fireEvent.pointerCancel(screen.getByTestId('p'));
    expect(onPointerCancel).toHaveBeenCalledTimes(1);
    expect(onPointerCancel).toHaveBeenCalledWith({
      shiftKey: false,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
    });
    expect(onPointerUp).not.toHaveBeenCalled();
  });

  it('captures the pointer and stops the page panning under it', () => {
    const onPointerDown = vi.fn();
    render(
      <Pressable
        testID='p'
        capturePointer
        onPointerDown={onPointerDown}
        dynamicStyle={{ opacity: 0.4 }}
      />
    );
    const el = screen.getByTestId('p');
    const capture = vi.fn();
    (el as unknown as { setPointerCapture: unknown }).setPointerCapture =
      capture;
    fireEvent.pointerDown(el);
    expect(capture).toHaveBeenCalledTimes(1);
    expect(onPointerDown).toHaveBeenCalledTimes(1);
    expect(el.style.touchAction).toBe('none');
    expect(el.style.opacity).toBe('0.4');
  });

  it('still reports the press when the capture throws', () => {
    const onPointerDown = vi.fn();
    render(
      <Pressable testID='p' capturePointer onPointerDown={onPointerDown} />
    );
    const el = screen.getByTestId('p');
    (el as unknown as { setPointerCapture: unknown }).setPointerCapture =
      () => {
        throw new Error('no active pointer');
      };
    fireEvent.pointerDown(el);
    expect(onPointerDown).toHaveBeenCalledTimes(1);
  });

  it('does not capture or set touch-action without capturePointer', () => {
    render(<Pressable testID='p' />);
    const el = screen.getByTestId('p');
    const capture = vi.fn();
    (el as unknown as { setPointerCapture: unknown }).setPointerCapture =
      capture;
    fireEvent.pointerDown(el);
    expect(capture).not.toHaveBeenCalled();
    expect(el.style.touchAction).toBe('');
  });

  it("as='div' is a button role that is not a tab stop", () => {
    const onClick = vi.fn();
    const onPointerDown = vi.fn();
    const onPointerUp = vi.fn();
    const onPointerCancel = vi.fn();
    render(
      <Pressable
        as='div'
        testID='key'
        label='C4'
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      />
    );
    const el = screen.getByTestId('key');
    expect(el.tagName).toBe('DIV');
    expect(el).toHaveAttribute('role', 'button');
    expect(el).toHaveAttribute('aria-label', 'C4');
    expect(el).not.toHaveAttribute('tabindex');
    expect(el).not.toHaveAttribute('aria-disabled');
    expect(el).not.toHaveAttribute('type');
    fireEvent.click(el);
    fireEvent.pointerDown(el);
    fireEvent.pointerUp(el);
    fireEvent.pointerCancel(el);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onPointerDown).toHaveBeenCalledTimes(1);
    expect(onPointerUp).toHaveBeenCalledTimes(1);
    expect(onPointerCancel).toHaveBeenCalledTimes(1);
  });

  it("as='div' disabled is aria-disabled and calls nothing", () => {
    const onClick = vi.fn();
    const onPointerDown = vi.fn();
    const onPointerUp = vi.fn();
    const onPointerCancel = vi.fn();
    render(
      <Pressable
        as='div'
        testID='key'
        disabled
        capturePointer
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      />
    );
    const el = screen.getByTestId('key');
    expect(el).toHaveAttribute('aria-disabled', 'true');
    expect(el).not.toHaveAttribute('disabled');
    fireEvent.click(el);
    fireEvent.pointerDown(el);
    fireEvent.pointerUp(el);
    fireEvent.pointerCancel(el);
    expect(onClick).not.toHaveBeenCalled();
    expect(onPointerDown).not.toHaveBeenCalled();
    expect(onPointerUp).not.toHaveBeenCalled();
    expect(onPointerCancel).not.toHaveBeenCalled();
  });

  it("as='div' keeps a given role and is ignored with href", () => {
    render(
      <>
        <Pressable as='div' testID='opt' role='option' />
        <Pressable as='div' testID='link' href='/docs' />
      </>
    );
    expect(screen.getByTestId('opt')).toHaveAttribute('role', 'option');
    expect(screen.getByTestId('link').tagName).toBe('A');
  });
});

describe('Spinner: ink tone, pixel size, hidden', () => {
  it('draws in the text colour, not a variant', () => {
    render(<Spinner tone='ink' variant='success' testID='s' color='#fff' />);
    const el = screen.getByTestId('s');
    expect(el.className).toContain('border-current');
    expect(el.className).toContain('border-t-transparent');
    expect(el.className).not.toContain('border-t-success');
    expect(el.className).not.toContain('border-muted');
    expect(el).not.toHaveAttribute('color');
  });

  it('keeps the variant by default', () => {
    render(<Spinner variant='success' testID='s' />);
    const el = screen.getByTestId('s');
    expect(el.className).toContain('border-t-success');
    expect(el.className).not.toContain('border-current');
    expect(el).toHaveAttribute('role', 'status');
    expect(el).toHaveAttribute('aria-label', 'Loading');
  });

  it('takes its box from pixelSize', () => {
    render(<Spinner pixelSize={14} testID='s' />);
    const el = screen.getByTestId('s');
    expect(el.style.width).toBe('14px');
    expect(el.style.height).toBe('14px');
  });

  it('is not announced when aria-hidden', () => {
    render(<Spinner aria-hidden testID='s' loadingText='Working' />);
    const el = screen.getByTestId('s');
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).not.toHaveAttribute('role');
    expect(el).not.toHaveAttribute('aria-label');
    expect(el).toBeEmptyDOMElement();
    expect(screen.queryByText('Working')).toBeNull();
  });
});

describe('Switch: testID', () => {
  it('renders it as data-testid on the switch', () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch testID='loop' checked={false} onCheckedChange={onCheckedChange} />
    );
    const el = screen.getByTestId('loop');
    expect(el).toHaveAttribute('role', 'switch');
    fireEvent.click(el);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});

describe('Box: range values', () => {
  it('announces a value and its range', () => {
    render(
      <Box
        testID='meter'
        role='progressbar'
        aria-label='Level'
        aria-valuenow={40}
        aria-valuemin={0}
        aria-valuemax={120}
        aria-valuetext='40 of 120'
      />
    );
    const el = screen.getByTestId('meter');
    expect(el).toHaveAttribute('role', 'progressbar');
    expect(el).toHaveAttribute('aria-valuenow', '40');
    expect(el).toHaveAttribute('aria-valuemin', '0');
    expect(el).toHaveAttribute('aria-valuemax', '120');
    expect(el).toHaveAttribute('aria-valuetext', '40 of 120');
  });

  it('has none of them when not given', () => {
    render(<Box testID='plain' />);
    const el = screen.getByTestId('plain');
    expect(el).not.toHaveAttribute('aria-valuenow');
    expect(el).not.toHaveAttribute('aria-valuetext');
  });
});

describe('ActionMenu: element anchor, subject, hint, selected', () => {
  const Anchored: React.FC<{
    open: boolean;
    rect: { left: number; bottom: number };
    cancelLabel?: string;
  }> = ({ open, rect, cancelLabel }) => {
    const handle = useRef<ElementHandle | null>(null);
    return (
      <>
        <Box testID='anchor' handle={handle} />
        {/* In place before the menu's layout effect reads the box. */}
        <Stub rect={rect} />
        <ActionMenu
          open={open}
          onClose={() => {}}
          anchor={handle}
          testID='menu'
          cancelLabel={cancelLabel}
          items={[{ label: 'One', onClick: () => {} }]}
        />
      </>
    );
  };
  const Stub: React.FC<{ rect: { left: number; bottom: number } }> = ({
    rect,
  }) => {
    React.useLayoutEffect(() => {
      const el = document.querySelector('[data-testid="anchor"]');
      if (el) {
        el.getBoundingClientRect = () =>
          ({
            left: rect.left,
            bottom: rect.bottom,
            top: rect.bottom - 20,
            right: rect.left + 50,
            width: 50,
            height: 20,
            x: rect.left,
            y: rect.bottom - 20,
            toJSON: () => ({}),
          }) as DOMRect;
      }
    }, [rect]);
    return null;
  };

  it("opens under the anchor element, at its left edge, and isn't dimmed", () => {
    const { rerender } = render(
      <Anchored open={false} rect={{ left: 100, bottom: 240 }} />
    );
    expect(screen.queryByTestId('menu')).toBeNull();
    rerender(<Anchored open rect={{ left: 100, bottom: 240 }} />);
    const menu = screen.getByTestId('menu');
    expect(menu.style.left).toBe('100px');
    expect(menu.style.top).toBe('240px');
    expect(menu.style.visibility).toBe('');
    const backdrop = menu.parentElement as HTMLElement;
    expect(backdrop.className).not.toContain('bg-black');
    // No Cancel entry unless a label is given.
    expect(screen.queryByText('Cancel')).toBeNull();
    expect(screen.getAllByRole('menuitem')).toHaveLength(1);
  });

  it('keeps the anchored panel inside the window', () => {
    const { rerender } = render(
      <Anchored open={false} rect={{ left: -30, bottom: 99999 }} />
    );
    rerender(<Anchored open rect={{ left: -30, bottom: 99999 }} />);
    const menu = screen.getByTestId('menu');
    expect(menu.style.left).toBe('8px');
    expect(menu.style.top).toBe(`${window.innerHeight - 8}px`);
  });

  it('has a Cancel entry when anchored with a label', () => {
    const { rerender } = render(
      <Anchored open={false} rect={{ left: 10, bottom: 10 }} />
    );
    rerender(
      <Anchored open rect={{ left: 10, bottom: 10 }} cancelLabel='Dismiss' />
    );
    expect(screen.getByText('Dismiss')).toBeInTheDocument();
  });

  it('says the subject before the entries and the hint after them', () => {
    render(
      <ActionMenu
        open
        onClose={() => {}}
        title='Track'
        subject='Bar 12'
        hint='Hold to preview'
        testID='menu'
        items={[{ label: 'Split', onClick: () => {}, testID: 'split' }]}
      />
    );
    const menu = screen.getByTestId('menu');
    const subject = screen.getByText('Bar 12');
    const hint = screen.getByText('Hold to preview');
    const item = screen.getByTestId('split');
    expect(menu).toContainElement(subject);
    expect(menu).toContainElement(hint);
    expect(
      subject.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      item.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    // Centred: the default Cancel entry follows the hint.
    const cancel = screen.getByText('Cancel');
    expect(
      hint.compareDocumentPosition(cancel) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('marks the current choice of a set', () => {
    const onClose = vi.fn();
    const pick = vi.fn();
    render(
      <ActionMenu
        open
        onClose={onClose}
        items={[
          { label: 'Treble', onClick: () => {}, selected: true },
          { label: 'Bass', onClick: pick, selected: false },
          { label: 'Rename', onClick: () => {} },
        ]}
      />
    );
    const radios = screen.getAllByRole('menuitemradio');
    expect(radios).toHaveLength(2);
    expect(radios[0]).toHaveAttribute('aria-checked', 'true');
    expect(radios[0].textContent).toContain('✓');
    expect(radios[1]).toHaveAttribute('aria-checked', 'false');
    expect(radios[1].textContent).not.toContain('✓');
    const plain = screen.getByRole('menuitem', { name: 'Rename' });
    expect(plain).not.toHaveAttribute('aria-checked');
    fireEvent.click(radios[1]);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(pick).toHaveBeenCalledTimes(1);
  });
});

describe('ScrollArea: handle, scroll, resize, drag, bounce', () => {
  it('scrolls to an offset through its handle', () => {
    const handle = createRef<ScrollAreaHandle>();
    render(
      <ScrollArea testID='s' handle={handle} direction='horizontal'>
        <div />
      </ScrollArea>
    );
    const el = screen.getByTestId('s');
    act(() => handle.current?.scrollTo({ x: 120 }));
    expect(el.scrollLeft).toBe(120);
    expect(el.scrollTop).toBe(0);
    act(() => handle.current?.scrollTo({ y: 30 }));
    expect(el.scrollLeft).toBe(120);
    expect(el.scrollTop).toBe(30);
  });

  it('scrolls smoothly when animated', () => {
    const handle = createRef<ScrollAreaHandle>();
    render(
      <ScrollArea testID='s' handle={handle}>
        <div />
      </ScrollArea>
    );
    const el = screen.getByTestId('s');
    const scrollTo = vi.fn();
    (el as unknown as { scrollTo: unknown }).scrollTo = scrollTo;
    act(() => handle.current?.scrollTo({ x: 5, y: 9, animated: true }));
    expect(scrollTo).toHaveBeenCalledWith({
      left: 5,
      top: 9,
      behavior: 'smooth',
    });
  });

  it('reports the offset scrolled to', () => {
    const onScroll = vi.fn();
    render(
      <ScrollArea testID='s' onScroll={onScroll} direction='both'>
        <div />
      </ScrollArea>
    );
    const el = screen.getByTestId('s');
    el.scrollLeft = 40;
    el.scrollTop = 7;
    fireEvent.scroll(el);
    expect(onScroll).toHaveBeenCalledWith({ x: 40, y: 7 });
  });

  it('reports its own size when laid out and when it changes', () => {
    const observers: { callback: () => void; nodes: Element[] }[] = [];
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        private entry: { callback: () => void; nodes: Element[] };
        constructor(callback: () => void) {
          this.entry = { callback, nodes: [] };
          observers.push(this.entry);
        }
        observe(node: Element) {
          this.entry.nodes.push(node);
        }
        unobserve() {}
        disconnect() {
          disconnect();
        }
      }
    );
    let width = 300;
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(
      () => width
    );
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(
      () => 80
    );
    const onResize = vi.fn();
    const { unmount } = render(
      <ScrollArea testID='s' onResize={onResize}>
        <div />
      </ScrollArea>
    );
    expect(onResize).toHaveBeenLastCalledWith({ width: 300, height: 80 });
    expect(observers).toHaveLength(1);
    expect(observers[0].nodes).toEqual([screen.getByTestId('s')]);
    width = 420;
    act(() => observers[0].callback());
    expect(onResize).toHaveBeenLastCalledWith({ width: 420, height: 80 });
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('does not observe without onResize', () => {
    const construct = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor() {
          construct();
        }
        observe() {}
        disconnect() {}
      }
    );
    render(
      <ScrollArea testID='s'>
        <div />
      </ScrollArea>
    );
    expect(construct).not.toHaveBeenCalled();
  });

  it('leaves a touch to the content when scrollEnabled is false', () => {
    render(
      <>
        <ScrollArea testID='off' scrollEnabled={false}>
          <div />
        </ScrollArea>
        <ScrollArea testID='on'>
          <div />
        </ScrollArea>
      </>
    );
    expect(screen.getByTestId('off').style.touchAction).toBe('none');
    expect(screen.getByTestId('on').style.touchAction).toBe('');
  });

  it('does not chain its scroll when bounces is false', () => {
    render(
      <>
        <ScrollArea testID='off' bounces={false}>
          <div />
        </ScrollArea>
        <ScrollArea testID='on'>
          <div />
        </ScrollArea>
        <ScrollArea testID='yes' bounces>
          <div />
        </ScrollArea>
      </>
    );
    expect(screen.getByTestId('off').className).toContain('overscroll-contain');
    expect(screen.getByTestId('on').className).not.toContain(
      'overscroll-contain'
    );
    expect(screen.getByTestId('yes').className).not.toContain(
      'overscroll-contain'
    );
  });
});

describe('Reveal', () => {
  it('shows an open block, named and reachable', () => {
    render(
      <Reveal
        open
        testID='r'
        role='region'
        aria-label='Advanced'
        className='mt-2'
        contentClassName='flex flex-col gap-4'
        closedClassName='-mb-4'
      >
        <button type='button'>Inside</button>
      </Reveal>
    );
    const el = screen.getByTestId('r');
    expect(el).toHaveAttribute('data-state', 'open');
    expect(el).toHaveAttribute('role', 'region');
    expect(el).toHaveAttribute('aria-label', 'Advanced');
    expect(el).toHaveAttribute('aria-hidden', 'false');
    expect(el).not.toHaveAttribute('inert');
    expect(el.className).toContain('grid-rows-[1fr]');
    expect(el.className).toContain('opacity-100');
    expect(el.className).toContain('mt-2');
    expect(el.className).not.toContain('-mb-4');
    const content = el.firstElementChild as HTMLElement;
    expect(content.className).toContain('flex flex-col gap-4');
    expect(content.className).toContain('min-h-0');
    expect(screen.getByText('Inside')).toBeInTheDocument();
  });

  it('keeps a closed block mounted, hidden and inert', () => {
    render(
      <Reveal open={false} testID='r' closedClassName='-mb-4'>
        <button type='button'>Inside</button>
      </Reveal>
    );
    const el = screen.getByTestId('r');
    expect(el).toHaveAttribute('data-state', 'closed');
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).toHaveAttribute('inert');
    expect(el.className).toContain('grid-rows-[0fr]');
    expect(el.className).toContain('opacity-0');
    expect(el.className).toContain('-mb-4');
    expect((el.firstElementChild as HTMLElement).className).toContain(
      'overflow-hidden'
    );
    // Still in the document: its height is animated, not its presence.
    expect(screen.getByText('Inside')).toBeInTheDocument();
  });

  it('clips while animating and not once open', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <Reveal open={false} testID='r' durationMs={300}>
        <span>Inside</span>
      </Reveal>
    );
    const content = () =>
      screen.getByTestId('r').firstElementChild as HTMLElement;
    expect(screen.getByTestId('r').style.transitionDuration).toBe('300ms');
    rerender(
      <Reveal open testID='r' durationMs={300}>
        <span>Inside</span>
      </Reveal>
    );
    expect(content().className).toContain('overflow-hidden');
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(content().className).toContain('overflow-hidden');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(content().className).not.toContain('overflow-hidden');
    // Closing clips again at once.
    rerender(
      <Reveal open={false} testID='r' durationMs={300}>
        <span>Inside</span>
      </Reveal>
    );
    expect(content().className).toContain('overflow-hidden');
  });

  it('animates for 200ms by default', () => {
    render(
      <Reveal open testID='r'>
        <span>Inside</span>
      </Reveal>
    );
    expect(screen.getByTestId('r').style.transitionDuration).toBe('200ms');
  });
});

describe('NativeSelect', () => {
  const options = [
    { value: 'piano', label: 'Piano' },
    {
      label: 'Strings',
      options: [
        { value: 'violin', label: 'Violin' },
        { value: 'cello', label: 'Cello', disabled: true },
      ],
    },
  ];

  it('is the browser select, with groups and a placeholder', () => {
    render(
      <NativeSelect
        aria-label='Instrument'
        testID='sel'
        id='instrument'
        value={null}
        onChange={() => {}}
        options={options}
        placeholder='Choose…'
        data={{ kind: 'instrument' }}
      />
    );
    const el = screen.getByTestId('sel') as HTMLElement & {
      value: string;
      disabled: boolean;
    };
    expect(el.tagName).toBe('SELECT');
    expect(el).toHaveAttribute('aria-label', 'Instrument');
    expect(el).toHaveAttribute('id', 'instrument');
    expect(el).toHaveAttribute('data-kind', 'instrument');
    expect(el.value).toBe('');
    const all = Array.from(el.querySelectorAll('option'));
    expect(all.map(o => o.textContent)).toEqual([
      'Choose…',
      'Piano',
      'Violin',
      'Cello',
    ]);
    expect(all[0]).toHaveAttribute('value', '');
    expect(all[0].disabled).toBe(true);
    expect(all[3].disabled).toBe(true);
    const groups = el.querySelectorAll('optgroup');
    expect(groups).toHaveLength(1);
    expect(groups[0]).toHaveAttribute('label', 'Strings');
    expect(groups[0].querySelectorAll('option')).toHaveLength(2);
    // The default look, in theme tokens.
    expect(el.className).toContain('border-border');
  });

  it('has no placeholder option without a placeholder', () => {
    render(
      <NativeSelect
        testID='sel'
        value='violin'
        onChange={() => {}}
        options={options}
      />
    );
    const el = screen.getByTestId('sel') as HTMLElement & {
      value: string;
      disabled: boolean;
    };
    expect(el.value).toBe('violin');
    expect(el.querySelectorAll('option')).toHaveLength(3);
  });

  it('reports the chosen value', () => {
    const onChange = vi.fn();
    render(
      <NativeSelect
        testID='sel'
        value='piano'
        onChange={onChange}
        options={options}
      />
    );
    fireEvent.change(screen.getByTestId('sel'), {
      target: { value: 'violin' },
    });
    expect(onChange).toHaveBeenCalledWith('violin');
  });

  it('can be disabled, and className replaces the default look', () => {
    render(
      <NativeSelect
        testID='sel'
        value='piano'
        onChange={() => {}}
        options={options}
        disabled
        className='h-8 text-xs'
      />
    );
    const el = screen.getByTestId('sel') as HTMLElement & {
      value: string;
      disabled: boolean;
    };
    expect(el.disabled).toBe(true);
    expect(el.className).toBe('h-8 text-xs');
  });
});

describe('Input: React Native line props', () => {
  it('does not put multiline or numberOfLines on the element', () => {
    render(<Input testID='in' multiline numberOfLines={3} defaultValue='a' />);
    const el = screen.getByTestId('in');
    expect(el.tagName).toBe('INPUT');
    expect(el).not.toHaveAttribute('multiline');
    expect(el).not.toHaveAttribute('numberoflines');
    expect(el).not.toHaveAttribute('numberOfLines');
  });
});

describe('Svg: fill rule, text font, ellipse', () => {
  it('draws them with their attributes', () => {
    render(
      <Svg testID='svg' width={10} height={10}>
        <SvgPath testID='path' d='M0 0L1 1Z' fillRule='evenodd' />
        <SvgText
          testID='text'
          x={1}
          y={2}
          fontStyle='italic'
          fontFamily='serif'
        >
          mf
        </SvgText>
        <SvgEllipse
          testID='ellipse'
          cx={5}
          cy={6}
          rx={3}
          ry={2}
          fill='currentColor'
          title='Note head'
        />
      </Svg>
    );
    expect(screen.getByTestId('path')).toHaveAttribute('fill-rule', 'evenodd');
    const text = screen.getByTestId('text');
    expect(text).toHaveAttribute('font-style', 'italic');
    expect(text).toHaveAttribute('font-family', 'serif');
    expect(text.textContent).toBe('mf');
    const ellipse = screen.getByTestId('ellipse');
    expect(ellipse.tagName.toLowerCase()).toBe('ellipse');
    expect(ellipse).toHaveAttribute('cx', '5');
    expect(ellipse).toHaveAttribute('cy', '6');
    expect(ellipse).toHaveAttribute('rx', '3');
    expect(ellipse).toHaveAttribute('ry', '2');
    expect(ellipse.querySelector('title')?.textContent).toBe('Note head');
  });
});

describe('root exports', () => {
  it('has the new components', () => {
    expect(root.Reveal).toBe(Reveal);
    expect(root.NativeSelect).toBe(NativeSelect);
    expect(root.SvgEllipse).toBe(SvgEllipse);
  });
});

describe('ActionMenu: placement, align, presenter', () => {
  it('opens above the element, lined up with its end', () => {
    const Above: React.FC = () => {
      const handle = useRef<ElementHandle | null>(null);
      React.useLayoutEffect(() => {
        const el = document.querySelector('[data-testid="above-anchor"]');
        if (el) {
          el.getBoundingClientRect = () =>
            ({ left: 100, right: 180, top: 300, bottom: 320 }) as DOMRect;
        }
        const menu = document.querySelector('[data-testid="above-menu"]');
        if (menu) {
          menu.getBoundingClientRect = () =>
            ({ width: 60, height: 90 }) as DOMRect;
        }
      }, []);
      const [open, setOpen] = React.useState(false);
      React.useEffect(() => setOpen(true), []);
      return (
        <>
          <Box testID='above-anchor' handle={handle} />
          <ActionMenu
            open={open}
            onClose={() => {}}
            anchor={handle}
            placement='above'
            align='end'
            testID='above-menu'
            items={[{ label: 'One', onClick: () => {} }]}
          />
        </>
      );
    };
    render(<Above />);
    const menu = screen.getByTestId('above-menu');
    // jsdom measures the panel as 0 by 0: right edge and top of the element.
    expect(menu.style.left).toBe('180px');
    expect(menu.style.top).toBe('296px');
  });

  it('accepts a presenter and never uses it', () => {
    const presenter = vi.fn().mockResolvedValue(null);
    root.setMenuPresenter(presenter);
    render(
      <ActionMenu
        open
        onClose={() => {}}
        onPresenterError={() => {}}
        items={[{ label: 'One', onClick: () => {} }]}
      />
    );
    expect(presenter).not.toHaveBeenCalled();
    root.setMenuPresenter(null);
  });
});

describe('Button: handle', () => {
  it('hands out the element handle beside the forwarded ref', async () => {
    const handle = React.createRef<ElementHandle>();
    const ref = React.createRef<HTMLButtonElement>();
    render(
      <root.Button handle={handle} ref={ref} testID='go'>
        Go
      </root.Button>
    );
    const button = screen.getByTestId('go');
    expect(ref.current).toBe(button);
    handle.current?.focus();
    expect(document.activeElement).toBe(button);
    expect(await handle.current?.measure()).toEqual({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    });
  });
});

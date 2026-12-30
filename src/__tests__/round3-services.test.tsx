/* global TextEncoder, ElementCreationOptions -- DOM names the lint globals do not list */
/**
 * The third round's platform services and the components over them:
 * `PersistentFileInput`, `useWindowSize`, `getPixelRatio`, the image
 * services and `CodeBlock`'s shared props.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import { PersistentFileInput } from '../ui/persistent-file-input';
import { getPixelRatio, useWindowSize } from '../lib/window-size';
import {
  canCropImage,
  cropImageTiles,
  setImageServices,
} from '../lib/image-services';
import type { PickedFile } from '../lib/file-services';
import { CodeBlock } from '../core/CodeBlock';
import * as components from '../index';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback?: string) => fallback ?? _key,
  }),
}));

describe('PersistentFileInput', () => {
  const setup = (
    props: Partial<React.ComponentProps<typeof PersistentFileInput>> = {}
  ) => {
    const onFiles = vi.fn<(files: PickedFile[]) => void>();
    const view = render(
      <PersistentFileInput
        accept='.fdx,.fountain'
        onFiles={onFiles}
        testID='import-file'
        {...props}
      >
        {open => (
          <button data-testid='open' onClick={open}>
            Import
          </button>
        )}
      </PersistentFileInput>
    );
    const input = screen.getByTestId('import-file') as HTMLInputElement;
    return { onFiles, input, ...view };
  };
  const choose = (input: HTMLInputElement, files: File[]) => {
    Object.defineProperty(input, 'files', { value: files, configurable: true });
    fireEvent.change(input);
  };

  it('keeps a hidden file input in the page, before the control', () => {
    const { input, container, rerender } = setup();
    expect(input.tagName).toBe('INPUT');
    expect(input.type).toBe('file');
    expect(input).toHaveAttribute('accept', '.fdx,.fountain');
    expect(input.multiple).toBe(false);
    expect(input).toHaveClass('hidden');
    expect(container.firstElementChild).toBe(input);
    rerender(
      <PersistentFileInput onFiles={vi.fn()} testID='import-file' multiple>
        {() => null}
      </PersistentFileInput>
    );
    // The same element, still there.
    expect(screen.getByTestId('import-file')).toBe(input);
    expect(input.multiple).toBe(true);
  });

  it('hands over the chosen files as PickedFiles and empties itself', async () => {
    const { onFiles, input } = setup();
    const file = new File(['INT. ROOM'], 'draft.fountain', {
      type: 'text/plain',
    });
    const clear = vi.fn();
    Object.defineProperty(input, 'value', {
      configurable: true,
      get: () => 'C:\\fakepath\\draft.fountain',
      set: clear,
    });
    choose(input, [file]);
    expect(onFiles).toHaveBeenCalledTimes(1);
    const [picked] = onFiles.mock.calls[0][0];
    expect(picked.name).toBe('draft.fountain');
    expect(picked.mime).toBe('text/plain');
    expect(picked.size).toBe(9);
    expect(await picked.text()).toBe('INT. ROOM');
    expect(Array.from(await picked.bytes())).toEqual(
      Array.from(new TextEncoder().encode('INT. ROOM'))
    );
    // So choosing the same file again reports it again.
    expect(clear).toHaveBeenCalledWith('');
  });

  it('hands over several files and nothing for an empty choice', () => {
    const { onFiles, input } = setup({ multiple: true });
    choose(input, []);
    expect(onFiles).not.toHaveBeenCalled();
    choose(input, [new File(['a'], 'a.txt'), new File(['b'], 'b.txt')]);
    expect(onFiles.mock.calls[0][0].map(f => f.name)).toEqual([
      'a.txt',
      'b.txt',
    ]);
  });

  it('opens the chooser from the control', () => {
    const { input } = setup();
    const click = vi.spyOn(input, 'click').mockImplementation(() => undefined);
    fireEvent.click(screen.getByTestId('open'));
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('disables the input', () => {
    const { input } = setup({ disabled: true });
    expect(input.disabled).toBe(true);
  });
});

describe('useWindowSize and getPixelRatio', () => {
  const original = {
    width: window.innerWidth,
    height: window.innerHeight,
    ratio: window.devicePixelRatio,
  };
  const set = (name: string, value: number | undefined) =>
    Object.defineProperty(window, name, { value, configurable: true });
  afterEach(() => {
    set('innerWidth', original.width);
    set('innerHeight', original.height);
    set('devicePixelRatio', original.ratio);
  });

  it('gives the window’s size and follows its resize', () => {
    set('innerWidth', 800);
    set('innerHeight', 600);
    const { result, unmount } = renderHook(() => useWindowSize());
    expect(result.current).toEqual({ width: 800, height: 600 });
    const before = result.current;
    // A resize event without a change keeps the same object (no render).
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toBe(before);
    set('innerWidth', 1200);
    set('innerHeight', 700);
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toEqual({ width: 1200, height: 700 });
    unmount();
    set('innerWidth', 10);
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toEqual({ width: 1200, height: 700 });
  });

  it('gives the screen’s pixel ratio, 1 when the browser states none', () => {
    set('devicePixelRatio', 3);
    expect(getPixelRatio()).toBe(3);
    set('devicePixelRatio', undefined);
    expect(getPixelRatio()).toBe(1);
  });
});

describe('image services', () => {
  const globals = globalThis as unknown as {
    createImageBitmap?: unknown;
  };
  const originalBitmap = globals.createImageBitmap;
  afterEach(() => {
    setImageServices({ cropImageTiles: undefined });
    globals.createImageBitmap = originalBitmap;
    vi.restoreAllMocks();
  });

  /** A decoder and a canvas that record what is drawn. */
  const stubCanvas = (width: number, height: number, context = true) => {
    const bitmap = { width, height, close: vi.fn() };
    const createImageBitmap = vi.fn(async (_blob: Blob) => bitmap);
    globals.createImageBitmap = createImageBitmap;
    const draws: number[][] = [];
    const canvases: HTMLCanvasElement[] = [];
    let tile = 0;
    const createElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(((
      tag: string,
      options?: ElementCreationOptions
    ) => {
      const element = createElement(tag, options);
      if (tag === 'canvas') {
        const canvas = element as HTMLCanvasElement;
        canvases.push(canvas);
        canvas.getContext = (() =>
          context
            ? {
                clearRect: vi.fn(),
                drawImage: (_image: unknown, ...numbers: number[]) => {
                  draws.push(numbers);
                },
              }
            : null) as unknown as HTMLCanvasElement['getContext'];
        canvas.toDataURL = () => `data:image/png;base64,tile${tile++}`;
      }
      return element;
    }) as typeof document.createElement);
    return { bitmap, createImageBitmap, draws, canvases };
  };

  it('cannot cut without a decoder, and says so', async () => {
    globals.createImageBitmap = undefined;
    expect(canCropImage()).toBe(false);
    await expect(
      cropImageTiles(new Uint8Array([1]), { columns: 2, rows: 2 })
    ).rejects.toThrow(/cropImageTiles/);
  });

  it('cuts a 4 x 4 sheet into 16 tiles, row by row', async () => {
    const { bitmap, createImageBitmap, draws, canvases } = stubCanvas(
      1023,
      514
    );
    expect(canCropImage()).toBe(true);
    const tiles = await cropImageTiles(new Uint8Array([1, 2, 3]), {
      columns: 4,
      rows: 4,
    });
    expect(tiles).toHaveLength(16);
    expect(tiles[0]).toBe('data:image/png;base64,tile0');
    expect(tiles[15]).toBe('data:image/png;base64,tile15');
    const blob = createImageBitmap.mock.calls[0][0];
    expect(blob.type).toBe('image/png');
    expect(blob.size).toBe(3);
    // A tile is the floor of a quarter; the rest is dropped.
    expect(canvases).toHaveLength(1);
    expect([canvases[0].width, canvases[0].height]).toEqual([255, 128]);
    expect(draws).toHaveLength(16);
    expect(draws[0]).toEqual([0, 0, 255, 128, 0, 0, 255, 128]);
    expect(draws[3]).toEqual([765, 0, 255, 128, 0, 0, 255, 128]);
    expect(draws[4]).toEqual([0, 128, 255, 128, 0, 0, 255, 128]);
    expect(draws[15]).toEqual([765, 384, 255, 128, 0, 0, 255, 128]);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });

  it('cuts other grids and passes the source’s MIME type on', async () => {
    const { createImageBitmap, draws } = stubCanvas(300, 100);
    const tiles = await cropImageTiles(new Uint8Array([1]), {
      columns: 3,
      rows: 1,
      mime: 'image/jpeg',
    });
    expect(tiles).toHaveLength(3);
    expect(createImageBitmap.mock.calls[0][0].type).toBe('image/jpeg');
    expect(draws.map(d => d[0])).toEqual([0, 100, 200]);
  });

  it('rejects an image it cannot cut, and still closes it', async () => {
    const empty = stubCanvas(3, 3);
    await expect(
      cropImageTiles(new Uint8Array([1]), { columns: 4, rows: 4 })
    ).rejects.toThrow(/could not be cut/);
    expect(empty.bitmap.close).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
    const noContext = stubCanvas(100, 100, false);
    await expect(
      cropImageTiles(new Uint8Array([1]), { columns: 2, rows: 2 })
    ).rejects.toThrow(/could not be cut/);
    expect(noContext.bitmap.close).toHaveBeenCalledTimes(1);
  });

  it('uses the app’s implementation when one is registered', async () => {
    globals.createImageBitmap = undefined;
    const custom = vi.fn(async () => ['a', 'b']);
    setImageServices({ cropImageTiles: custom });
    expect(canCropImage()).toBe(true);
    const bytes = new Uint8Array([9]);
    expect(await cropImageTiles(bytes, { columns: 2, rows: 1 })).toEqual([
      'a',
      'b',
    ]);
    expect(custom).toHaveBeenCalledWith(bytes, { columns: 2, rows: 1 });
    setImageServices({ cropImageTiles: undefined });
    expect(canCropImage()).toBe(false);
  });
});

describe('CodeBlock shared props', () => {
  const clipboard = (writeText: (text: string) => Promise<void>) =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

  it('carries test ids and names its copy button', () => {
    render(
      <CodeBlock
        code='bun add x'
        title='Install'
        testID='code'
        copyLabel='Copy it'
      />
    );
    const block = screen.getByTestId('code');
    expect(block.textContent).toContain('Install');
    expect(block.textContent).toContain('bun add x');
    const copy = screen.getByTestId('code-copy');
    expect(block.contains(copy)).toBe(true);
    expect(copy).toHaveAttribute('title', 'Copy it');
    expect(copy).toHaveAttribute('aria-label', 'Copy it');
    expect(copy).toHaveAttribute('type', 'button');
  });

  it('names the button from the translation without a label', () => {
    render(<CodeBlock code='x' testID='code' />);
    expect(screen.getByTestId('code-copy')).toHaveAttribute(
      'title',
      'Copy code'
    );
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeTruthy();
  });

  it('copies the code and then calls onCopy', async () => {
    const writeText = vi.fn(async () => undefined);
    clipboard(writeText);
    const onCopy = vi.fn();
    render(<CodeBlock code='bun add x' testID='code' onCopy={onCopy} />);
    fireEvent.click(screen.getByTestId('code-copy'));
    await waitFor(() => expect(onCopy).toHaveBeenCalledTimes(1));
    expect(writeText).toHaveBeenCalledWith('bun add x');
  });

  it('does not call onCopy when the clipboard refuses', async () => {
    const writeText = vi.fn(async () => {
      throw new Error('denied');
    });
    clipboard(writeText);
    const onCopy = vi.fn();
    render(<CodeBlock code='x' testID='code' onCopy={onCopy} />);
    fireEvent.click(screen.getByTestId('code-copy'));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    expect(onCopy).not.toHaveBeenCalled();
  });

  it('has no copy button without its header, and no test id by default', () => {
    render(<CodeBlock code='x' testID='code' showHeader={false} />);
    expect(screen.queryByTestId('code-copy')).toBeNull();
    const { container } = render(<CodeBlock code='y' />);
    expect(container.querySelector('[data-testid]')).toBeNull();
  });
});

describe('the package exports the third round', () => {
  it('by name', () => {
    for (const name of [
      'OutsidePressBox',
      'PersistentFileInput',
      'useWindowSize',
      'getPixelRatio',
      'canCropImage',
      'cropImageTiles',
      'setImageServices',
      'SvgDefs',
      'SvgMarker',
      'SvgPolyline',
      'CodeBlock',
      'Markdown',
      'GraphSurface',
    ]) {
      expect(components, name).toHaveProperty(name);
    }
  });
});

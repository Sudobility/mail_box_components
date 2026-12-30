import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  acceptsFile,
  bytesToUri,
  canPickFile,
  canSaveFile,
  pickFile,
  saveFile,
  setFileServices,
  type PickedFile,
} from '../lib/file-services';
import { encodeBase64 } from '../lib/file-services.shared';

const createObjectURL = vi.fn((_blob: Blob) => 'blob:made');
const revokeObjectURL = vi.fn();

beforeEach(() => {
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
  // jsdom has neither.
  Object.assign(URL, { createObjectURL, revokeObjectURL });
});

afterEach(() => {
  setFileServices({ saveFile: undefined, pickFile: undefined });
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('saveFile', () => {
  it('downloads through a temporary anchor and revokes the URL', async () => {
    vi.useFakeTimers();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe('notes.txt');
        expect(this.href).toBe('blob:made');
        expect(this.isConnected).toBe(true);
      });
    expect(canSaveFile()).toBe(true);
    await saveFile({ name: 'notes.txt', mime: 'text/plain', data: 'hello' });
    expect(click).toHaveBeenCalledTimes(1);
    const blob = createObjectURL.mock.calls[0][0];
    expect(blob.type).toBe('text/plain');
    expect(blob.size).toBe(5);
    expect(document.querySelector('a[download]')).toBeNull();
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:made');
  });

  it('takes bytes', async () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await saveFile({
      name: 'a.bin',
      mime: 'application/octet-stream',
      data: new Uint8Array([1, 2, 3, 4]),
    });
    expect(createObjectURL.mock.calls[0][0].size).toBe(4);
  });

  it('goes to the registered implementation instead', async () => {
    const custom = vi.fn().mockResolvedValue(undefined);
    setFileServices({ saveFile: custom });
    const options = { name: 'a.txt', mime: 'text/plain', data: 'x' };
    await saveFile(options);
    expect(custom).toHaveBeenCalledWith(options);
    expect(createObjectURL).not.toHaveBeenCalled();
  });
});

describe('pickFile', () => {
  const stubClick = (act: (input: HTMLInputElement) => void) =>
    vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (
      this: HTMLInputElement
    ) {
      act(this);
    });

  it('resolves the chosen files from a hidden input', async () => {
    stubClick(input => {
      expect(input.type).toBe('file');
      expect(input.accept).toBe('.txt,image/*');
      expect(input.multiple).toBe(true);
      expect(input.isConnected).toBe(true);
      Object.defineProperty(input, 'files', {
        value: [new File(['héllo'], 'a.txt', { type: 'text/plain' })],
      });
      input.dispatchEvent(new Event('change'));
    });
    expect(canPickFile()).toBe(true);
    const files = await pickFile({ accept: '.txt,image/*', multiple: true });
    expect(files).toHaveLength(1);
    expect(files[0]).toMatchObject({
      name: 'a.txt',
      mime: 'text/plain',
      size: 6,
    });
    expect(await files[0].text()).toBe('héllo');
    expect(Array.from(await files[0].bytes())).toEqual([
      104, 195, 169, 108, 108, 111,
    ]);
    expect(document.querySelector('input[type=file]')).toBeNull();
  });

  it('resolves [] when the chooser is cancelled', async () => {
    stubClick(input => {
      expect(input.multiple).toBe(false);
      input.dispatchEvent(new Event('cancel'));
    });
    expect(await pickFile()).toEqual([]);
    expect(document.querySelector('input[type=file]')).toBeNull();
  });

  it('goes to the registered implementation instead', async () => {
    const picked: PickedFile[] = [];
    const custom = vi.fn().mockResolvedValue(picked);
    setFileServices({ pickFile: custom });
    expect(await pickFile({ accept: '.pdf' })).toBe(picked);
    expect(custom).toHaveBeenCalledWith({ accept: '.pdf' });
  });
});

describe('setFileServices', () => {
  it('keeps a key left out and resets one given as undefined', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const pick = vi.fn().mockResolvedValue([]);
    setFileServices({ saveFile: save });
    setFileServices({ pickFile: pick });
    await saveFile({ name: 'a', mime: 'text/plain', data: '' });
    expect(save).toHaveBeenCalledTimes(1);
    setFileServices({ saveFile: undefined });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await saveFile({ name: 'a', mime: 'text/plain', data: '' });
    expect(save).toHaveBeenCalledTimes(1);
    await pickFile();
    expect(pick).toHaveBeenCalledTimes(1);
  });
});

describe('bytesToUri', () => {
  it('gives an object URL and revokes it once on release', () => {
    const made = bytesToUri(new Uint8Array([1, 2, 3]), 'image/png');
    expect(made.uri).toBe('blob:made');
    expect(createObjectURL.mock.calls[0][0].type).toBe('image/png');
    made.release();
    made.release();
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
  });
});

describe('acceptsFile', () => {
  const pdf = { name: 'Report.PDF', mime: 'application/pdf' };
  const png = { name: 'a.png', mime: 'image/png' };

  it('accepts everything without a list', () => {
    expect(acceptsFile(undefined, pdf)).toBe(true);
    expect(acceptsFile(' ', pdf)).toBe(true);
  });

  it('matches extensions, MIME types and wildcards', () => {
    expect(acceptsFile('.pdf', pdf)).toBe(true);
    expect(acceptsFile('.pdf', png)).toBe(false);
    expect(acceptsFile('image/*', png)).toBe(true);
    expect(acceptsFile('image/*', pdf)).toBe(false);
    expect(acceptsFile('application/pdf, .png', png)).toBe(true);
    expect(acceptsFile('text/plain', pdf)).toBe(false);
    expect(acceptsFile('*/*', pdf)).toBe(true);
  });
});

describe('encodeBase64', () => {
  it('encodes every padding case', () => {
    const bytes = (text: string) =>
      new Uint8Array(Array.from(text, c => c.charCodeAt(0)));
    expect(encodeBase64(new Uint8Array())).toBe('');
    expect(encodeBase64(bytes('f'))).toBe('Zg==');
    expect(encodeBase64(bytes('fo'))).toBe('Zm8=');
    expect(encodeBase64(bytes('foo'))).toBe('Zm9v');
    expect(encodeBase64(bytes('foobar'))).toBe('Zm9vYmFy');
    expect(encodeBase64(new Uint8Array([0, 255, 254, 253]))).toBe('AP/+/Q==');
  });
});

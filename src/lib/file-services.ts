/**
 * File services: saving a file, picking files, showing bytes.
 *
 * The same functions, with the same signatures, are exported by
 * `@sudobility/components-rn` (`src/lib/file-services.ts`), so code shared
 * through `@sudobility/ui/components` can export and import files without a
 * platform file. An app can take over either with
 * `setFileServices({ saveFile, pickFile })`; without one, on web:
 *
 * - `saveFile({ name, mime, data })` downloads the data: a `Blob`, an object
 *   URL and a temporary `<a download>`. It resolves once the download is
 *   handed to the browser (which does not say whether the user kept it).
 *   `canSaveFile()` is true in a browser.
 * - `pickFile({ accept, multiple })` opens the browser's file chooser through
 *   a hidden `<input type="file">` and resolves the chosen files, `[]` when
 *   the chooser is cancelled (the input's `cancel` event; a browser without
 *   that event leaves the promise pending). It must be called from a user
 *   gesture. `canPickFile()` is true in a browser.
 * - `bytesToUri(bytes, mime)` gives an object URL for an `<img>`/`<a>`;
 *   `release()` revokes it.
 *
 * On React Native `saveFile`/`pickFile` go to the app's registered
 * implementation; the defaults there are the share sheet for text and
 * nothing for picking, and `bytesToUri` gives a base64 data URI.
 */
import {
  getFileServices,
  type PickFileOptions,
  type PickedFile,
  type SaveFileOptions,
} from './file-services.shared';

export { acceptsFile, setFileServices } from './file-services.shared';
export type {
  FileServices,
  PickFileOptions,
  PickedFile,
  SaveFileOptions,
} from './file-services.shared';

/** `BlobPart[]`: TypeScript wants a `Uint8Array` proven ArrayBuffer-backed. */
type BlobParts = ConstructorParameters<typeof Blob>[0];

const hasDom = (): boolean =>
  typeof document !== 'undefined' && typeof URL !== 'undefined';

const readBlob = (blob: Blob, as: 'bytes' | 'text'): Promise<unknown> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.onload = () => resolve(reader.result);
    if (as === 'text') reader.readAsText(blob);
    else reader.readAsArrayBuffer(blob);
  });

/** A DOM `File` as the `PickedFile` both platforms hand out. */
export function pickedFileFromFile(file: File): PickedFile {
  return {
    name: file.name,
    mime: file.type,
    size: file.size,
    bytes: async () =>
      new Uint8Array(
        typeof file.arrayBuffer === 'function'
          ? await file.arrayBuffer()
          : ((await readBlob(file, 'bytes')) as ArrayBuffer)
      ),
    text: async () =>
      typeof file.text === 'function'
        ? file.text()
        : ((await readBlob(file, 'text')) as string),
  };
}

/**
 * Whether `saveFile` can work here. `kind: 'text'` asks only about text data
 * (React Native can share text without a registered implementation); the
 * default asks about any data.
 */
export function canSaveFile(_kind?: 'text' | 'binary'): boolean {
  if (getFileServices().saveFile) return true;
  return hasDom() && typeof URL.createObjectURL === 'function';
}

/** Saves data as a file (web: a download). Rejects when it cannot. */
export async function saveFile(options: SaveFileOptions): Promise<void> {
  const custom = getFileServices().saveFile;
  if (custom) return custom(options);
  if (!canSaveFile()) throw new Error('saveFile: no document to download in');
  const blob = new Blob([options.data] as BlobParts, { type: options.mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = options.name;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // After the click has been taken: revoking at once cancels it in Safari.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Whether `pickFile` can work here. */
export function canPickFile(): boolean {
  if (getFileServices().pickFile) return true;
  return typeof document !== 'undefined';
}

/** Lets the user choose files. Resolves `[]` when cancelled. */
export async function pickFile(
  options: PickFileOptions = {}
): Promise<PickedFile[]> {
  const custom = getFileServices().pickFile;
  if (custom) return custom(options);
  if (!canPickFile()) throw new Error('pickFile: no document to pick in');
  return new Promise<PickedFile[]>(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    if (options.accept) input.accept = options.accept;
    input.multiple = options.multiple === true;
    input.style.display = 'none';
    const finish = (files: PickedFile[]) => {
      input.remove();
      resolve(files);
    };
    input.addEventListener('change', () =>
      finish(Array.from(input.files ?? []).map(pickedFileFromFile))
    );
    input.addEventListener('cancel', () => finish([]));
    document.body.appendChild(input);
    input.click();
  });
}

/**
 * A URI that shows bytes (an image `src`, a link). Web: an object URL, held
 * until `release()`. React Native: a base64 data URI.
 */
export function bytesToUri(
  bytes: Uint8Array,
  mime: string
): { uri: string; release(): void } {
  const uri = URL.createObjectURL(
    new Blob([bytes] as BlobParts, { type: mime })
  );
  let released = false;
  return {
    uri,
    release: () => {
      if (released) return;
      released = true;
      URL.revokeObjectURL(uri);
    },
  };
}

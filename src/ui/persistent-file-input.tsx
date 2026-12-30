import React, { useRef } from 'react';
import { pickedFileFromFile } from '../lib/file-services';
import type { PickedFile } from '../lib/file-services.shared';

/**
 * PersistentFileInput: a file chooser that stays mounted, around the
 * control that opens it.
 *
 * `children` is a function: it gets `open`, which shows the chooser, and
 * returns the control (a toolbar button). The files chosen go to `onFiles`
 * as `PickedFile`s, the type `pickFile` and `DropZone` give. One interface
 * on both platforms (the React Native twin in `@sudobility/components-rn`
 * takes the same props):
 *
 * - **Web (this file):** a hidden `<input type="file">` that stays in the
 *   page, before the children, carrying `testID` as `data-testid`, so a
 *   browser test can hand it files directly (`setInputFiles`), which
 *   `pickFile` (an input made for one dialog) cannot take. `open` clicks
 *   it. The input is emptied after each choice, so choosing the same file
 *   again reports it again.
 * - **React Native:** there is no such element: `open` calls `pickFile`
 *   with the same `accept` / `multiple` (the picker the app registered with
 *   `setFileServices`), and `open` is `undefined` when no picker is
 *   registered (`canPickFile()` is false), so the control can hide itself.
 *
 * @example
 * ```tsx
 * <PersistentFileInput accept=".fdx,.fountain" onFiles={load} testID="import-file">
 *   {open => <Button onClick={open}>Import</Button>}
 * </PersistentFileInput>
 * ```
 */
export interface PersistentFileInputProps {
  /**
   * What to offer, as the `accept` attribute of `<input type="file">`:
   * comma-separated extensions, MIME types and wildcards.
   */
  accept?: string;
  /** Let the user choose several. Default false. */
  multiple?: boolean;
  /** The files chosen (never an empty list). */
  onFiles: (files: PickedFile[]) => void;
  disabled?: boolean;
  /** For tests: `data-testid` on the hidden input (web). */
  testID?: string;
  /**
   * The control. `open` shows the chooser; it is `undefined` where there is
   * none (React Native without a registered picker).
   */
  children: (open: (() => void) | undefined) => React.ReactNode;
}

export const PersistentFileInput: React.FC<PersistentFileInputProps> = ({
  accept,
  multiple = false,
  onFiles,
  disabled = false,
  testID,
  children,
}) => {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type='file'
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        data-testid={testID}
        className='hidden'
        tabIndex={-1}
        onChange={event => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          if (files.length > 0) onFiles(files.map(pickedFileFromFile));
        }}
      />
      {children(() => input.current?.click())}
    </>
  );
};

PersistentFileInput.displayName = 'PersistentFileInput';

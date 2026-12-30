/**
 * DropZone: an area files can be dropped on.
 *
 * The same component, with the same props, is exported by
 * `@sudobility/components-rn` (`src/ui/DropZone`).
 *
 * - Web (this file): a `<div>` taking drag-and-drop of files from the desktop.
 *   While files are dragged over it, it carries `data-active="true"` and
 *   `activeClassName`. On drop, the files that pass `accept` (the syntax of
 *   `<input type="file" accept>`) go to `onFiles`; a drop with none that
 *   pass calls nothing. `disabled` turns all of it off, and the browser then
 *   does what it does with a dropped file.
 * - React Native: renders the children in a `View`. react-native-macos takes
 *   file drops; iOS, Android and Windows have no drop to offer.
 *
 * Offer `pickFile` next to it: a drop is never the only way in.
 */
import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { cn } from '../lib/utils';
import {
  acceptsFile,
  pickedFileFromFile,
  type PickedFile,
} from '../lib/file-services';

export interface DropZoneProps {
  children?: ReactNode;
  /** Called with the dropped files that pass `accept`. */
  onFiles: (files: PickedFile[]) => void;
  /** As `<input type="file" accept>`: `.pdf`, `image/*`, `text/plain`. */
  accept?: string;
  disabled?: boolean;
  className?: string;
  /** Added while files are dragged over the zone. */
  activeClassName?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

const hasFiles = (event: DragEvent): boolean =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files');

export function DropZone({
  children,
  onFiles,
  accept,
  disabled = false,
  className,
  activeClassName,
  testID,
}: DropZoneProps): ReactNode {
  const [active, setActive] = useState(false);
  // dragenter/dragleave also fire for every child crossed: count them.
  const depth = useRef(0);

  const leave = () => {
    depth.current = 0;
    setActive(false);
  };

  const handlers = disabled
    ? {}
    : {
        onDragEnter: (event: DragEvent) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          depth.current += 1;
          setActive(true);
        },
        onDragOver: (event: DragEvent) => {
          if (!hasFiles(event)) return;
          // Without this the browser refuses the drop.
          event.preventDefault();
          if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
        },
        onDragLeave: (event: DragEvent) => {
          if (!hasFiles(event)) return;
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) setActive(false);
        },
        onDrop: (event: DragEvent) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          leave();
          const files = Array.from(event.dataTransfer?.files ?? [])
            .map(pickedFileFromFile)
            .filter(file => acceptsFile(accept, file));
          if (files.length > 0) onFiles(files);
        },
      };

  const isActive = active && !disabled;
  return (
    <div
      className={cn(className, isActive && activeClassName)}
      data-active={isActive ? 'true' : undefined}
      data-testid={testID}
      {...handlers}
    >
      {children}
    </div>
  );
}
DropZone.displayName = 'DropZone';

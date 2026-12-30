/* global createImageBitmap -- a DOM function the lint globals do not list */
/**
 * Image services: cutting an image into tiles.
 *
 * The same functions, with the same signatures, are exported by
 * `@sudobility/components-rn` (`src/lib/image-services.ts`). An app can
 * replace the default with `setImageServices({ cropImageTiles })`.
 *
 * - Web (this file): the image is decoded with `createImageBitmap` and each
 *   tile is drawn on an off-screen canvas and read back as a PNG `data:`
 *   URL. A tile is `floor(width / columns)` by `floor(height / rows)`
 *   pixels; what is left over at the right and bottom edges is dropped.
 * - React Native: there is no canvas; without a registered service
 *   `canCropImage()` is false and `cropImageTiles` rejects.
 */
import {
  getImageServices,
  type CropImageTilesOptions,
} from './image-services.shared';

export { setImageServices } from './image-services.shared';
export type {
  CropImageTilesOptions,
  ImageServices,
} from './image-services.shared';

/** Whether `cropImageTiles` can work here. */
export function canCropImage(): boolean {
  if (getImageServices().cropImageTiles) return true;
  return (
    typeof document !== 'undefined' && typeof createImageBitmap === 'function'
  );
}

/**
 * Cuts an image into `columns` x `rows` tiles, row by row, as PNG `data:`
 * URLs.
 */
export async function cropImageTiles(
  bytes: Uint8Array,
  options: CropImageTilesOptions
): Promise<string[]> {
  const custom = getImageServices().cropImageTiles;
  if (custom) return custom(bytes, options);
  if (!canCropImage()) {
    throw new Error('cropImageTiles: no canvas to cut an image on');
  }
  const { columns, rows, mime = 'image/png' } = options;
  const bitmap = await createImageBitmap(
    new Blob([new Uint8Array(bytes)], { type: mime })
  );
  try {
    const cellWidth = Math.floor(bitmap.width / columns);
    const cellHeight = Math.floor(bitmap.height / rows);
    const canvas = document.createElement('canvas');
    canvas.width = cellWidth;
    canvas.height = cellHeight;
    const context = canvas.getContext('2d');
    if (!context || !cellWidth || !cellHeight) {
      throw new Error('cropImageTiles: the image could not be cut');
    }
    return Array.from({ length: columns * rows }, (_, index) => {
      context.clearRect(0, 0, cellWidth, cellHeight);
      context.drawImage(
        bitmap,
        (index % columns) * cellWidth,
        Math.floor(index / columns) * cellHeight,
        cellWidth,
        cellHeight,
        0,
        0,
        cellWidth,
        cellHeight
      );
      return canvas.toDataURL('image/png');
    });
  } finally {
    bitmap.close();
  }
}

/**
 * @sudobility/components
 *
 * A comprehensive React component library and design system.
 *
 * @author John Qiu Huang
 * @license MIT
 */

// === CORE UTILITIES ===
export { cn } from './lib/utils';
export {
  canCopyText,
  canShare,
  copyText,
  openUrl,
  shareContent,
} from './lib/platform-services';
export type { OpenUrlOptions, ShareContent } from './lib/platform-services';
// Platform services with one interface on web and React Native.
export {
  KeyboardShortcutRoot,
  matchesShortcut,
  useKeyboardShortcut,
} from './lib/keyboard-shortcut';
export type {
  KeyEventLike,
  KeyboardShortcutEvent,
  KeyboardShortcutOptions,
  KeyboardShortcutRootProps,
  MatchShortcutOptions,
} from './lib/keyboard-shortcut';
export {
  OutsidePressBox,
  OutsidePressLayer,
  useOutsidePress,
} from './lib/outside-press';
export type {
  OutsidePressBoxProps,
  OutsidePressLayerProps,
  OutsidePressOptions,
  OutsidePressRef,
} from './lib/outside-press';
export {
  bytesToUri,
  canPickFile,
  canSaveFile,
  pickFile,
  saveFile,
  setFileServices,
} from './lib/file-services';
export type {
  FileServices,
  PickFileOptions,
  PickedFile,
  SaveFileOptions,
} from './lib/file-services';
export { DropZone } from './ui/drop-zone';
export type { DropZoneProps } from './ui/drop-zone';
export { PasteArea } from './ui/paste-area';
export type { PasteAreaProps } from './ui/paste-area';
export type {
  DataAttributes,
  DynamicStyle,
  ElementBox,
  ElementHandle,
  ElementKeyEvent,
  ElementSize,
  InputHandle,
  PressModifiers,
  PressPoint,
  ScrollAreaHandle,
  ScrollOffset,
  WindowPoint,
} from './lib/element-props';
export { getPixelRatio, useWindowSize } from './lib/window-size';
export {
  canCropImage,
  cropImageTiles,
  setImageServices,
} from './lib/image-services';
export type {
  CropImageTilesOptions,
  ImageServices,
} from './lib/image-services';
export { PersistentFileInput } from './ui/persistent-file-input';
export type { PersistentFileInputProps } from './ui/persistent-file-input';
// A prose renderer (its parser is `lib/markdown.shared.ts`) and a
// pannable, zoomable node graph, with React Native twins of the same props.
export * from './ui/markdown';
export * from './lib/markdown.shared';
export * from './ui/graph-surface';
// The browser's own select, and a block that animates its own show / hide.
export * from './ui/native-select';
export * from './ui/reveal';

// === PRIMITIVES ===
export * from './primitives';

// === FORMS ===
export * from './forms';

// === UI COMPONENTS (not in categories) ===
export * from './ui/action-button';
// A caller-opened list of actions (the RN twin is the system's alert sheet).
export * from './ui/action-menu';
export * from './ui/app-links';
export * from './ui/address-link';
export * from './ui/animated-section';
export * from './ui/backdrop';
export * from './ui/fade-in-image';
export * from './ui/lazy-flat-list';
export * from './ui/banner';
export * from './ui/button';
export * from './ui/level-slider';
export * from './ui/segmented-control';
export * from './ui/command';
export * from './ui/design-system-components';
export * from './ui/focus-indicator';
// Responsive form dialog: full-screen on phones, centred dialog from sm up.
// The deprecated `Modal` points here, so it has to be reachable from the root.
export * from './ui/form-modal';
export * from './ui/gradient-icon-container';
export * from './ui/icon-container';
export * from './ui/icon-text';
export * from './ui/item-list';
export * from './ui/info-box';
export * from './ui/keyboard-shortcut';
export * from './ui/logo';
export * from './ui/morph-transition';
export * from './ui/page-section-header';
export * from './ui/parallax-scroll';
export * from './ui/quick-actions';
export * from './ui/reveal-on-scroll';
export * from './ui/section-badge';
export * from './ui/section-header';
export * from './ui/settings-list';
// The RN `Skeleton`'s counterpart (shared code draws loading rows with it).
export * from './ui/skeleton';
export * from './ui/skip-navigation';
export * from './ui/select';
export * from './ui/sort-dropdown';
// Swipe-to-reveal row actions on React Native; the row alone on the web.
export * from './ui/swipe-actions';
export * from './ui/tooltip';
export * from './ui/version-badge';
export * from './ui/visually-hidden';
export * from './ui/text-input-modal';
export * from './ui/timer-display';
export * from './ui/confetti';
// Cross-platform primitives with React Native twins of the same props:
// a details/summary disclosure, vector elements, a drag surface, a
// reorderable list.
export * from './ui/disclosure';
export * from './ui/svg';
export * from './ui/drag-surface';
export * from './ui/reorder-list';

// === NAVIGATION ===
export * from './navigation';

// === DATA DISPLAY ===
export * from './data-display';

// === CHARTS ===
export * from './charts';

// === MEDIA ===
export * from './media';

// === MODALS ===
export * from './modals';

// === INTERACTIVE ===
export * from './interactive';

// === CORE COMPONENTS ===
export * from './core';

// === FEATURE COMPONENTS ===
export * from './features';

// === KYC COMPONENTS ===
export * from './kyc';

// === LAYOUT COMPONENTS ===
export * from './layout';

// === OPTIMIZATION COMPONENTS ===
export * from './optimization';

// === DEV TOOLS ===
export * from './dev-tools';

// === HOOKS ===
export * from './hooks';

// === UTILITIES ===
export {
  formatFileSize,
  convertFileSize,
  parseFileSize,
} from './utils/formatFileSize';

// Performance & Optimization utilities
export * from './utils';

// Performance monitoring
export {
  getPerformanceMonitor,
  initializePerformanceMonitoring,
  type PerformanceMetrics,
} from './optimization/performance-monitoring';

// === LEGACY EXPORTS (deprecated, use new paths) ===
// Note: Specialized domain components (Web3, Email, Fitness, Real Estate, etc.)
// have been moved to separate packages:
// - @sudobility/web3-components
// - @sudobility/email-components
// - @sudobility/fitness-components
// - @sudobility/realestate-components
// See migration guide for details.

// === DEFAULT EXPORT ===
import { cn } from './lib/utils';

export default {
  utils: {
    cn,
  },
};

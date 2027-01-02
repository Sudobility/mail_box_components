# mail_box_components (@sudobility/components)

> **Git: never auto-commit or auto-push.** Leave work in the working tree; run
> `git commit`/`push`/`gh pr create`/`scripts/push_all.sh` only when the user asks
> in that turn. Approval for an earlier change does not carry forward, and
> finishing a task is not permission to commit it. Stay on the current branch —
> no feature branches.

A React component library built on Radix UI primitives, styled with Tailwind and
the centralized `@sudobility/design` tokens. Ships ES modules only (no UMD) with
TypeScript declarations. Bun; React 19 (peer `>=18`), TypeScript 6, Vite 8,
Vitest 4, Tailwind 4. Single npm package with 48 domain subpath exports (built
from top-level `src/` folders via the `exports` map) — not a monorepo, no
`packages/` dir. Published to GitHub Packages (`.npmrc` scopes `@sudobility`). The
React Native port is `@sudobility/components-rn` (repo `mail_box_components_rn`) —
if a component exists here and not in RN, port it there rather than reimplementing.

Each component's own behavior and rationale live in its file header comment —
read the component before changing it. This file holds only cross-cutting facts.

## Commands

- `bun install` — dependencies
- `bun run build` — `tsc && vite build && scripts/fix-esm-imports.mjs`
- `bun run dev` — vite build --watch
- `bun run type-check` — `tsc --noEmit`
- `bun run lint` — ESLint flat config, `--max-warnings 0`
- `bun run format` / `format:check` — prettier
- `bun run test:unit` — vitest run (single file: `bun run test:unit src/__tests__/button.test.tsx`)
- `bun run test:ui` — vitest UI

## Architecture & load-bearing facts

- **Dual-package design system.** Depends on the separate `@sudobility/design`
  package (sibling `../design_system`) for tokens, colors, typography and variant
  functions (`variants as v`, e.g. `v.button.primary.default()` → Tailwind class
  strings). It is listed in the Rollup `external` array (vite.config.ts) so it is
  not bundled; consumers provide it as a peer.
- **Styling composition order is `cn(cvaVariants, designSystemClass, userClassName)`**
  — base, then design system, then overrides. `cn()` (`src/lib/utils.ts`) is
  clsx + tailwind-merge to resolve Tailwind conflicts; variants are defined with
  `class-variance-authority` (CVA); design classes come from `@sudobility/design`.
- **Component pattern:** `forwardRef` + `cn` + CVA, `displayName` set, exported
  from the component file *and* from its category `index.ts`. **A new component is
  invisible until its category index reaches the main barrel** `src/index.ts` —
  verify both hops.
- **Radix UI** supplies accessible unstyled primitives (dialog, alert-dialog,
  select, switch, tabs, label, slot for the polymorphic `asChild`); wrap them with
  Tailwind + `cn()`.
- **Tailwind:** dark mode via the `class` strategy; HSL CSS-custom-property
  theming (`hsl(var(--primary))`, …). An arbitrary-value class only exists in a
  consuming app whose Tailwind build scans this file — state such geometry as a
  `style`, not a class, when the component must stand alone.
- **Theme** (`src/core/theme/`): `ThemeProvider` + `useTheme()`, `Theme.LIGHT/DARK/SYSTEM`.
- **Build:** `tsc && vite build && node scripts/fix-esm-imports.mjs`. Vite 8
  library mode, ES format only (`formats: ['es']`); entries are `src/index.ts`
  plus one per domain subpath (derived from the `exports` map in vite.config.ts),
  output `dist/<name>.js` + `.d.ts` via `vite-plugin-dts`, `@/` → `src`, peer deps
  externalized. `fix-esm-imports.mjs` rewrites tsc's extensionless relative
  imports to explicit `./x.js` / `./dir/index.js` so Node's ESM loader resolves them.
- **Testing:** Vitest + jsdom + React Testing Library, setup `src/test/setup.ts`,
  global APIs enabled, 80% coverage thresholds. Geometry-dependent behavior
  (menu placement, etc.) jsdom cannot see is checked in a consuming app's browser e2e.
- **ESLint** flat config (`eslint.config.js`): `@typescript-eslint`, react-hooks,
  react-refresh, prettier-as-error; unused vars ignore `^_`; `no-console` warn
  (allows `warn`/`error`).

## Shared with React Native (`@sudobility/ui` contract)

`@sudobility/ui/components` is generated from this package and
`@sudobility/components-rn`: a name or prop is shared only when both declare
it with the same type text. So a prop meant for shared code is declared in the
component's own props interface (not only inherited from HTML attributes),
with the same name and type as the RN twin, and a prop that means nothing
here is still accepted and ignored with a comment saying so (`Pressable`
`onLongPress` / `activeOpacity`, `ScrollArea` `keyboardShouldPersistTaps`,
`LazyFlatList` `onRefresh`, `SwipeActions`). Common pieces:
`lib/element-props.ts` (`data` → `data-*`, `dynamicStyle`, `ElementSize`),
`testID` → `data-testid`. Platform services with one signature on both:
`lib/platform-services.ts`, `lib/file-services.ts` (`saveFile`, `pickFile`,
`bytesToUri`, `setFileServices`), `lib/keyboard-shortcut.tsx`,
`lib/outside-press.tsx`; the `*.shared.ts` files are byte-identical copies of
the RN package's and must stay so. A new hook or function also needs its name
in `ui/scripts/gen-contract.mjs` (`values` / `types` of `components`).

Third round (5.3.87), same rules:

- `lib/element-props.ts`: `DynamicStyle` also carries the font (`fontFamily`,
  `fontWeight`, `fontStyle`, `textDecorationLine` / `Style`), a string
  `lineHeight`, per-edge border colours and `position`; a `false` in `data`
  is written out as `"false"` (pass `flag || undefined` for
  present-only-when-on); `ElementHandle` (`handle` of `Box`: focus, scroll
  into view, measure; also the ref `useOutsidePress` and `DragSurface
  relativeTo` take; `elementOf` gets the DOM element back), `InputHandle`
  (`handle` of `Input` / `TextArea`: focus, blur, select), `PressPoint`
  (`Box onPressAt`), `WindowPoint`.
- Handles are a `handle` prop, never `ref`: the generator leaves `ref` out
  (its type differs per platform).
- `lib/window-size.ts` (`useWindowSize`, `getPixelRatio`),
  `lib/image-services.ts` (`cropImageTiles`, `canCropImage`,
  `setImageServices`; off-screen canvas here), `lib/outside-press.tsx`
  `OutsidePressBox`, `ui/persistent-file-input.tsx` (the hidden
  `<input type="file">` that stays mounted for `setInputFiles`),
  `ui/markdown.tsx` (own parser `lib/markdown.shared.ts`, React elements,
  never `innerHTML`; an allow-list sanitiser for `allowHtml`),
  `ui/graph-surface.tsx` (own drawing: transform layer, SVG edges, pointer
  pan, wheel zoom; geometry in `lib/graph-surface.shared.ts`), `core/CodeBlock`
  (the existing component, now with `copyLabel`, `onCopy`, `testID`; its
  `filename` mode stays web only).
- `ReorderList` / `ReorderItem` keep the browser's HTML drag and drop (a
  Playwright `dragTo` works) and report `onReorder(from, to, { side,
  fromList, toList })`; lists with one `group` share a drag through a
  module-level store. `data-active` on an item is the drag-over marker
  unless the caller's own `data` has an `active` key; `data-drop` is always
  the side.
- `Checkbox native` renders the browser's visible `<input type="checkbox">`
  (Playwright `.check()` by test id); the default keeps the `sr-only` input.
- `*.shared.ts` now also: `image-services.shared.ts`, `markdown.shared.ts`,
  `graph-surface.shared.ts` (byte-identical to the RN package's).
- Also in 5.3.87 (gaps reported by `music_ui`): `DynamicStyle`
  `translateX` / `translateY` / `scale` / `rotate` (one CSS `transform`) and
  `boxShadow`; `Pressable` `aria-busy`, `aria-description`, `ripple`
  (ignored), `onPointerCancel`, `capturePointer` (pointer capture in a
  try/catch + `touch-action: none`), `as='div'` (a `role="button"` div
  outside the tab order); `Spinner` `tone='ink'` (`currentColor`),
  `pixelSize`, `aria-hidden`, `testID`; `Switch testID`; `Button handle` (an `ElementHandle`); `Box`
  `aria-valuenow` / `min` / `max` / `text`; `ScrollArea` `handle`
  (`ScrollAreaHandle.scrollTo`), `onScroll`, `onResize`, `scrollEnabled`,
  `bounces`; `ActionMenu` `anchor` as a point **or** a `Box handle` ref,
  `placement`, `align`, `subject`, `hint`, item `selected`
  (`setMenuPresenter` is accepted and unused here); `Input` `multiline` /
  `numberOfLines` (ignored: one line); `SvgPath fillRule`, `SvgText`
  `fontStyle` / `fontFamily`, `SvgEllipse`.
- `ui/native-select.tsx` `NativeSelect` is the browser's `<select>`
  (`<optgroup>`, a disabled placeholder option; a test can `selectOption`).
  `ui/reveal.tsx` `Reveal { open }` animates its own show / hide
  (`grid-template-rows`, `inert` + `aria-hidden` while closed). It is not
  `interaction/collapsible.tsx` `Collapsible`, which owns a trigger.

Fourth round (5.3.88), rough edges the product libraries reported:

- `ui/graph-surface.tsx`: `minimap` (+ `minimapClassName`, `minimapLabel`;
  bottom-right, 200 × 150, drag in it pans, the wheel over it zooms about
  the view's centre; layout in `graphMinimapLayout` of the shared file),
  `doubleClickZoom` (×2 at the pointer, Shift: out; opt-in), two-finger
  pinch on touch screens (part of `zoomable`: pointer events, mouse
  pointers are not counted), `onViewChange`, `handle`
  (`GraphSurfaceHandle`: `setView`, `fitView`, `zoomIn`, `zoomOut`).
- `ActionMenu`: `aria-label` (a name without the drawn `title`),
  `density='compact'`, `itemClassName`, `onClose(reason)`
  (`ActionMenuCloseReason`: `select` before the entry's `onClick`,
  `cancel`, `escape`, `outside`), `passThrough` (anchored: the backdrop
  takes no pointer; a capture-phase `pointerdown` / `contextmenu` on the
  document closes the menu and the event goes on to its target, so a right
  click elsewhere reopens the host's menu at the new point);
  `MenuPresenter` gets the anchor's `ElementBox` as a third argument.
  Escape closes an open menu from anywhere (5.3.91): a capture-phase
  `keydown` on the document, stopped there, so what is under the menu does
  not also act on it; `escapeScope='menu'` keeps it to the focused menu.
- 5.3.91: `ContentContainerStyle` (`ContentLayout contentContainerStyle`)
  is `object`, so React's `CSSProperties` and, through `@sudobility/ui`'s
  contract, React Native's `ViewStyle` are both accepted without React
  Native types here. `CodeBlock`'s check mark has one timer: a second copy
  restarts its two seconds, unmount clears it.
- Bug fixes: `Spinner tone='ink'` drops the design system's ring colours
  (it kept `dark:border-*`); `ScrollArea hideScrollbar` adds one
  `::-webkit-scrollbar` rule to the page (`data-scrollbar="hidden"`);
  `Button variant='link'` is `LINK_CLASSES` (tokens only, no
  `text-blue-600 dark:text-blue-400`).
- `ScrollArea centerContent` (one wrapping box, `min-width: 100%` +
  `max-content`); `Pressable onPointerCancel(event: PressModifiers)`;
  `Text pressRole='none'` (a pressable text with no link role, tab stop,
  Enter key or pointer cursor); `ReorderItem dropMarker={false}` (no
  `data-active` of its own; `draggable={false}` renders
  `draggable="false"` and starts no drag); `CodeBlock` `copyIcon`,
  `copiedIcon`, `emptyText` (`''` draws the empty block) and a thin
  scrollbar by inline style. Types `ElementBox`, `PressModifiers`.

Wallet screens (5.3.89), shared through `@sudobility/ui/components/web3`:

- `src/web3` (`@sudobility/components/web3`) is where the wallet components
  live. The standalone `@sudobility/web3-components` (2.0.16, still used
  directly by `heavymath_app`, `mail_box`, `building_blocks`) was built
  from this folder when it was `packages/web3-components`; it is no longer
  built from this repo. Do not rename or retype what it has in common with
  this folder without checking those users.
- `web3/wallet-environment.ts`: `detectWalletEnvironment()` (extensions:
  not Safari, not a mobile browser; built-in wallet: Brave, Opera),
  `setWalletEnvironmentDetector(detector | null)`, `WalletEnvironment`.
  The RN package exports the same three with the same signatures (there:
  "none" unless a detector is registered).
- The RN twins take the web's props (`WalletIcon wallet / connector`,
  `WalletOption.onClick: () => void`, `WalletMenuItem.icon` a component,
  the `AuthStatus` / `ChainType` enums of `@sudobility/types`): a prop
  changed here is changed there, then `bun run contract` in `ui`.

## Peer dependencies (required by consumers)

`react`/`react-dom` ≥18 · `@sudobility/design` · `@sudobility/types` · the
`@radix-ui/react-*` primitives (dialog, alert-dialog, select, switch, tabs,
label, slot) · `@heroicons/react` · `class-variance-authority` · `clsx` ·
`tailwind-merge` · `react-router-dom` · `react-i18next`/`i18next` · `web-vitals`.
Optional peers (only for the components that use them, `peerDependenciesMeta`):
`firebase`, `@sudobility/di`, `recharts`, `@revenuecat/purchases-js`. The
`subscription/` provider is self-contained (mirrors the RN port) and does **not**
depend on `@sudobility/subscription_lib`; the real RevenueCat wiring lives in the
consuming pages layer (`subscription_pages`).

## i18n

`react-i18next`/`i18next` are peers; `useLocalizedNavigate` does language-prefixed
routing; `LanguageValidator`/`LocalizedLink` live in `src/core/i18n-routing/`.

## Structure

`src/` groups components by domain; put a new one in the matching category and
export it up the barrel chain:

- `primitives/` — `layout/`, `typography/`, `feedback/` building blocks
- `forms/` — `inputs/`, `advanced/`, `builders/`
- `ui/` — generic flat components (Button, Card, Modal, Tabs, Select, …) + `toast/`
- `navigation/`, `data-display/`, `charts/`, `media/`, `modals/`, `interactive/`
- `core/` — app-level (`auth/`, `error/`, `i18n-routing/`, `icons/`, `theme/`, …)
- `layout/` — page-level (slot-based `Footer`/`Topbar`, `MasterDetailLayout`, …)
- `features/`, `kyc/`, plus domain folders (`finance/`, `healthcare/`, …)
- `optimization/`, `dev-tools/` (`PerformancePanel`), `hooks/`, `utils/`
- `platforms/` — `WebStyleGenerator` turns design-system data into Tailwind classes
- `lib/` — `cn()` · `test/` — vitest setup · `__tests__/`

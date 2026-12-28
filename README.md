# @premiummg/ui

The Premium MG design system: brand tokens, a Tailwind preset, and ready-to-use React
components, shared across every Premium application (`timesheet-payroll-system`,
`pmg-intranet`, and future apps) instead of each one hand-copying and slowly drifting from
`BRAND.md`.

Targets **React 19** and **Tailwind v4**.

## Install

This package publishes to GitHub Packages under the `@premiummg` scope. Add to the
consuming app's `.npmrc` (or `~/.npmrc`):

```
@premiummg:registry=https://npm.pkg.github.com/
```

You'll also need a GitHub personal access token with `read:packages` scope available as
`NODE_AUTH_TOKEN` (or in `~/.npmrc` as `//npm.pkg.github.com/:_authToken=...`) to install it.
`~/.npmrc` means a `.npmrc` file in **your own user home directory** - not the project's own
`.npmrc` (the one with just the `@premiummg:registry=...` line above), and not committed to any
repo. Concretely:

- macOS/Linux: `~/.npmrc` → `/home/<you>/.npmrc` (or `/Users/<you>/.npmrc` on macOS)
- Windows: `~/.npmrc` → `C:\Users\<you>\.npmrc`

So the token line goes in a file at, e.g., `C:\Users\jsmith\.npmrc` (Windows) or
`/home/jsmith/.npmrc` (Linux) - create the file if it doesn't exist yet. Putting the token in the
*project's* `.npmrc` instead would commit it to git the next time someone runs `git add`.

```bash
npm install @premiummg/ui
```

`react` and `react-dom` (`^19.0.0`) are **peer dependencies**, not bundled - the consuming
app supplies its own copy rather than getting a second React instance. Every current
Premium app already has this.

## Set up Tailwind

`@premiummg/ui` ships its theme as a Tailwind **preset** (colors, fonts) plus a plain CSS
file (custom properties, `@font-face`, and the `.pmg-*` / `.btn-primary` / `.input-field`
utility layer) - not a compiled bundle of utility classes. Your app's own Tailwind build
still generates the utilities components use, which is why `content` below must include
this package.

**1. Compose the preset in your `tailwind.config.js`:**

```js
import pmgPreset from '@premiummg/ui/tailwind-preset';

export default {
  presets: [pmgPreset],
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    './node_modules/@premiummg/ui/dist/**/*.{js,cjs}',
  ],
};
```

**2. Import the brand CSS in your app's own CSS entry, after your Tailwind import** (so the
`@layer components` rules land inside Tailwind's own components layer):

```css
/* Tailwind v4 */
@import "tailwindcss";
@config "./tailwind.config.js";
@import "@premiummg/ui/styles.css";
```

```css
/* Tailwind v3 */
@tailwind base;
@tailwind components;
@tailwind utilities;
@import "@premiummg/ui/styles.css";
```

Do this once, in one file. Do not `<link>` `styles.css` directly - it has to pass through
your own Tailwind/PostCSS build so `@layer` and the font-face `url()` paths resolve.

## Use a component

```tsx
import { Button, Card, Alert } from '@premiummg/ui';

function Example() {
  return (
    <Card padding>
      <Alert variant="warning" text="This timesheet is over budget." />
      <Button variant="primary">Save changes</Button>
      <Button variant="secondary">Cancel</Button>
    </Card>
  );
}
```

## Components (v0.14.0)

| Component | Notes |
|---|---|
| `Button` | `variant`: `primary` (MAIN red, `.btn-primary`) / `secondary` (neutral outline) / `danger` (alias of `primary` - the brand book uses the same red for both) / `onColor` (white pill for app chrome that itself sits on a solid colored field, e.g. `PageHeader`'s own `actions` slot - no fixed text color, supply it via `style`/`className` since the field it sits on isn't always the same color) / `onColorOutline` (the quieter outlined sibling for the other actions on that same field: Cancel, Message). `size`: `xs` (a compact inline action, e.g. beside other chips in a table row) / `sm` / `md` / `lg` (`SiteButton`'s own hero-CTA padding, for app chrome that wants that same weight) / `xl` (one more step up from `lg` - no real spot for it exists in the app yet, so it's an extrapolation of the scale rather than a match for something real). `children`, not `text` - unlike `Alert`, a button routinely needs an icon next to a label, so it stays a real composition slot like every native `<button>`. `type` defaults to `"button"`, not the HTML default of `"submit"`, so one dropped into a `<form>` never submits it by accident. |
| `Card` | Bordered rounded container. `padding` defaults to **false**. |
| `Alert` | Inline banner. `variant`: `error` / `success` / `warning` / `info`, each with its own icon and left-edge accent. `text`, not `children` - every real use is one line of message text, not a composition slot. |
| `FormLabel` | `text`, not `children` - always the field's own name, never a composition slot. `required` adds a red asterisk, `optional` adds a "(optional)" hint - override that word itself via `optionalLabel`, e.g. for a bilingual consumer. |
| `FieldError` | Renders nothing without a `message`. Validation text under a field. |
| `CountBadge` | Small red pill for a total, e.g. next to a `PageHeader` title. |
| `StatusBadge` | Capitalized pill. `tone`: `success` / `warning` / `error` / `neutral` cover the four standard colors with no Tailwind classes to write - defaults to `neutral` when neither `tone` nor `colorClass` is given. `colorClass` stays for anything outside those four (an app's own semantic wrapper, e.g. `RoleBadge`/`TimesheetStatusBadge`, still owns its own status vocabulary) and wins when both are given. Optional `style` passthrough for a color that isn't a Tailwind class at all (an arbitrary brand color, e.g. `RankBadge`'s filled top step). `dot` (a Tailwind background class, e.g. `'bg-green-500'`) adds a small colored dot before the label - omit for the plain pill, the common case; folds in two sibling-app components (`StatusPill`/`TimesheetStatusBadge`) that each hand-rolled this exact same dot-plus-pill markup around their own status color ramp. |
| `StatusDot` | Three-state access dot (`active` + optional `identityActive`). `variant="presence"` pins it to an avatar's corner. The three tooltip/aria-label strings override via `inactiveLabel`/`deactivatedLabel`/`activeLabel`, e.g. for a bilingual consumer. |
| `RankBadge` | One badge out of an ordered ramp - a role, a priority, a tier - where each step should read as more or less weight than its neighbors. Give it `levels` (your values, ordered low to high) for the built-in on-brand ramp - the exact one the app's own role badges use, outline opacity/ink weight stepping up with a filled `color` (defaults to Premium red) on the last, top entry - with no Tailwind classes to write. Pass `styles` instead (value -> Tailwind classes) for full manual control, e.g. a sister brand with its own complete color system. A value missing from either still renders, as a neutral outline pill, rather than coming out unstyled. |
| `Pagination` | Range + total (`.pmg-figure` numerals), Prev/Next. Hides itself at 1 page unless `children` is given. `ofLabel`/`prevLabel`/`nextLabel` override the three fixed strings, e.g. for a bilingual consumer. |
| `Modal` | Centered overlay, closes on Escape or backdrop click. Optional `title` + `description` cover the confirm/edit-modal shape every real one already hand-rolls (an `<h3>`, sometimes a `<p>` under it, both inside a `p-6` wrapper) - `title` alone gets a looser bottom margin than `title` + `description` together, matching the two spacings real modals split between. `children` still renders under them for the actual body (a form, a confirm/cancel row); omit `title`/`description` and build your own header in `children` for anything richer. `maxWidth` / `zIndex` overridable. |
| `SearchInput` | Debounced text input with a clear button, `.input-field` styling. |
| `FormActions` | The buttons of a form: Save, Submit or Create and Cancel, in a row at the right with a rule above. **Where they go: at the bottom of the form, after the last field, as the last element inside the `<form>`. Never in `PageHeader`'s band.** The band of a form page only announces the record (eyebrow, title, status); the actions come once the form is filled in. Give the quieter button first (`Button variant="secondary"` for Cancel) and the main one last (`Button type="submit"`), so it ends at the right edge. |
| `PageHeader` | The red band shell every real page opens with - `.pmg-field` + `.pmg-bars`, rounded at the top, with an optional back-link row (arrow + `backLabel`, omit `onBack` for a page with nothing to go back to). `title`/`count`/`actions` cover the common index-page row (an item-start layout, so a taller `actions` button never pushes the title down away from the back-link; `actions` itself wraps onto its own line rather than overflowing when it holds more than one control on a narrow screen). `children`, given, replaces that row entirely - the escape hatch for a detail page's avatar+status pill or a form page's eyebrow date line, which don't fit the same three props. `color`/`barsColor` override the field and the bars independently (any CSS color) - same device and reason as `ColorField`'s own `color`/`barsColor`, a sister brand reusing this shell with its own palette. `countColor` styles the count figure independently of all three - its default `white/70` assumes a dark-enough field, which a custom `color` doesn't guarantee. |
| `SortableColumnHeader` | `<th>` with a sort toggle button and up/down indicator. |
| `TablePlaceholderRow` | Single centered `<tr>` for a table's loading/empty state. `loading` shows a spinning `FiRefreshCw` above `loadingText` - the same icon the app already hand-rolls next to a loading table, here built in instead of copied at every call site. `size`: `sm` (14px icon) / `md` (18px, default) both match real spinners elsewhere in the app; `lg` (24px) is one step extrapolated, no real spot for it yet. |
| `RowLink` | Makes one table cell a real link - stretched to fill it (`absolute inset-0`), so middle-click, Ctrl/Cmd/Shift-click and "Open in new tab" all work natively, which a plain `<tr onClick={...}>` can never support (a `<tr>` has no `href`). Render it as a child of a `<td>` (never a `<tr>` directly - invalid HTML, React warns), with that `<td>` given `className="relative"`. `onNavigate` (optional) runs on a plain left-click instead of a full page reload, e.g. `() => navigate(href)`; omit it to let every click - plain left included - fall through to the browser. A second interactive element in the same cell needs its own `relative` (plus a higher `z-index` if it still doesn't win) to stay independently clickable. See its `PrimaryCellClickable` story. |
| `FilterLabel` | Tiny uppercase facet label. `text`, not `children`. |
| `FilterPill` | Toggleable filter chip; `active` fills brand red. |
| `FilterRow` | A label + a row of `FilterPill`s + "Clear" (override via `clearLabel`, e.g. for a bilingual consumer). Renders nothing with no options. `options` is `Array<string \| { value, label }>` - plain strings when the value IS the label (role, status), `{value, label}` when the display name can repeat and only `value` identifies the option (division/company/team names) - see its two stories, `PlainStringOptions` and `IdKeyedOptions`, for one of each rather than guessing the shape from the type alone. |
| `DashedAddButton` | Full-width dashed "add" affordance (line items, etc). |
| `IconButton` | Icon-only button; `aria-label` is required (it also becomes the tooltip). `tone`: `neutral` (quiet gray, a row action), `danger` (red on hover, delete/remove), `onColor` (outlined, for a colored band). `size`: `sm` (`p-1.5`, a table row) / `md` (36px square, next to a band button). |
| `TextButton` | A button that reads as a link. `tone`: `muted` (underlined gray, "Retry", "Clear all filters") / `accent` (brand red, no underline until hover). |
| `RipplingLinkModal` | Finds the Rippling worker for one employee and links them. The app supplies `loadCandidates` (the worker list), `onLink` (saves the link, reject to fail), `employeeName`, and every text via `labels` (EN/FR is the app's job). `onlyWorkerIds` narrows the offer; `zIndex` opens it over another modal. Shared by every app whose users come from identity-service. |
| `RipplingFillModal` | Shows the fields Rippling has and a record lacks and fills them in one click. The app supplies `loadFields`, `onFill`, `fieldLabel` and `labels`. |
| `RipplingBulkLinkModal` | Bulk "Match with Rippling": a suggested worker per employee, confident matches ticked, link the ticked in one go or search by hand through `RipplingLinkModal` (`linkOne`). The app supplies `loadSuggestions`, `onLinkBulk`, `linkOne` and `labels`; the reason, skip-code and status labels come in `labels` too. |
| `RipplingBulkFillModal` | Bulk "fill missing info from Rippling" for every linked employee. The app supplies `loadPreview`, `onApply(employeeIds)`, `fieldLabel` and `labels`. |
| `RipplingImportModal` | Creates accounts for Rippling workers that have none. The app supplies `loadCandidates`, `onApply`, the `roles` and `divisions` to choose from, `managerOptionalRoles`, its own `renderManagerField`, `formatDate` and `labels`. Shows the temporary passwords once, with a copy button. |
| `ToggleChip` | Outlined pill with an icon for on/off options in a row (`active` fills brand red). Omit `onClick` for a read only indicator that follows other state. |
| `PasswordInput` | Show/hide toggle. Either spread a form library's `register()` result via `registration`, OR pass plain `value`/`onChange`/`name` for a consumer not using one - provide exactly one of the two. The toggle's two aria-labels override via `showLabel`/`hideLabel`, e.g. for a bilingual consumer. |
| `OverflowMenu` | "More actions" popover; `items` vs `dangerItems` (divided, red). `onDark` inverts the trigger for a red field. Narrower (`w-56`) below the `sm` breakpoint - the trigger is usually one of several icon buttons clustered together rather than flush against the screen's own right edge, so the full `w-64` can push the menu's left edge past x=0 on a narrow phone. Its own wrapper is `inline-block`, not a bare `<div>` - see the note below the table on why that matters for where the dropdown actually lands. `align` (`"right"` default / `"left"`, same contract as `WeekNav`'s own `align`) picks which edge the menu grows from - a trigger near the left edge of its own container needs `"left"`, or `"right"` pushes the menu off-screen. |
| `ScrollableTable` | Wraps a table with fade edges + chevron nudge buttons on overflowing sides. `dragToScroll` (off by default) adds click-and-drag panning with the mouse - horizontal only, vertical scroll is untouched; a real drag (past a 10px threshold - loose enough to not misread an ordinary click's own involuntary jitter as a drag) suppresses the click that would otherwise fire underneath (a row's own `onClick`, a `RowLink`), a plain click is left alone. Never arms at all on a table that already fits (nothing to pan), so a click there is never at risk either. Touch already pans natively by swiping, so this is gated to mouse pointers only, both in the drag logic itself and in the `cursor: grab` affordance (`hover: hover` and `pointer: fine` only). |
| `FieldGroup` | `.pmg-bracket` section heading + `Card` panel, with an optional footnote. `action` renders opposite the title, outside the panel - a status indicator (e.g. `StatusBadge`) for a group that represents one on/off state rather than a set of fields, such as `MfaSetupPanel` below. |
| `ErrorBoundary` | Class boundary with a branded fallback; auto-reloads once on a stale deployed-chunk error. `color`/`barsColor` override the fallback's ground and texture color independently (any CSS color) - a sister brand reusing the same shell (corner bracket, texture, one action) with its own palette instead of a second fallback component. `title`/`body`/`reloadLabel` override the fallback's three text strings the same way, e.g. for a bilingual consumer - ignored when `fallback` replaces the whole thing. |
| `DarkModeToggle` | Sun/moon icon button. Controlled - pair it with `useDarkMode`. `ariaLabel` overrides the aria-label, e.g. for a bilingual consumer; defaults to the English copy. |
| `PremiumLogo` | The Premium wordmark itself (bundled as inline assets - no files to copy into a consuming app's `public/`). `size`: `sm`/`md`/`lg`/`xl`. `variant`: `stacked`/`horizontal`. `mode="auto"` (default) watches `html.dark` and swaps artwork with the theme; `mode="light"`/`"dark"` pins it instead, for a surface whose own color is fixed regardless of theme (a solid-red band, a footer that's always Premium Black). `lang` (the same `Lang` type `LanguageToggle` uses, default `'en'`) swaps in the French artwork ("Bâti avec coeur" in place of "Built with heart") - the tagline is baked into the image, not real text, so a translated tagline means a whole swapped asset, the same "ship a file per state" approach `mode` already uses for light/dark. `mode="auto"` renders both artworks and lets `html.dark` pick one through CSS (`dark:hidden` / `hidden dark:inline`) - it never reads `document` during render, so it prerenders and hydrates without a mismatch. |
| `Toaster` + `ToastProvider` | A full toast subsystem, not just the display component: wrap the app in `ToastProvider` once, mount `Toaster` once, call `useToast().toast(message, variant)` anywhere. `emitToast(...)` fires one from outside React (an axios interceptor, a top-level handler) - a no-op if no provider is mounted yet. `Toaster` itself takes no props - correctly, not a gap - since it only ever displays whatever the context currently holds; its own story's four buttons (each colored to match the variant it fires) are the closest thing to a Controls panel it has. |
| `DatePicker` | Day/month/year calendar dropdown (built on `date-fns`, now a real dependency of this package). `minDate`/`maxDate`, plus `unavailableDates` (shown struck-through, unselectable). `locale` (a date-fns `Locale`, e.g. `import { fr } from 'date-fns/locale'`) localizes month/day names and headers; `clearLabel`/`todayLabel`/`unavailableTitle` override the remaining fixed strings - both for a bilingual consumer. |
| `TimePicker` | Brand-matched replacement for the native `<input type="time">`, for the same reason `DatePicker` exists for dates: a 3-wheel scroll picker (hour / minute, steps of 5 / AM-PM), `value`/`onChange` as `"HH:MM"` 24h strings - same format the native input produces, so nothing downstream has to change to adopt it. `clearLabel`/`doneLabel` override the footer's two fixed strings, e.g. for a bilingual consumer. Also exports `parseTimeValue`/`toTimeValue`/`hour12Of`/`periodOf` for a consumer that needs to work with the same format without opening the picker itself. Unlike `DatePicker`, its open panel is portaled to `<body>` and positioned with `fixed` from the trigger's own rect rather than living in place - a compact row (e.g. a start/end-time pair next to other fields) is often tight enough that the panel has no room to open without covering real controls a few rows down. |
| `NotificationBell` + `NotificationBellEmpty` | The icon-with-badge-that-opens-a-dropdown shell shared by a notifications bell, a "pending review" counter, and an unread-messages list - trigger, outside-click-to-close, header (+ optional action), scrollable body, optional footer link. The body is `children`, fully custom, since a notification row and a "5 timesheets pending" row don't share a shape worth forcing into one prop. See its stories for all three use cases built on the same shell. |
| `MonthNav` | Prev/next month arrows + a click-to-open month/year picker. `months` restricts it to a specific sorted list (otherwise unrestricted going back, capped at the current month going forward). `variant="hero"` for sitting on a solid brand-color field. `locale` (a date-fns `Locale`) localizes month names and the header; `currentLabel` overrides the "Current month" footer text - both for a bilingual consumer. |
| `WeekNav` | Same idea as `MonthNav`, one level down - a week (Monday-anchored) picker whose dropdown still lets you jump by month/year to get there. `weeks` restricts it the same way `MonthNav`'s `months` does; `align` picks which edge the dropdown hangs from. Same `locale`/`currentLabel` overrides as `MonthNav`, for a bilingual consumer. |

| `AuthShell` + `AuthError` | The shared page shell for a sign-in flow (sign in, two-factor, set new password, ...): centered card, brand band, dark-mode toggle, footer line - built on `PremiumLogo`. Presentational only: `isDark`/`onToggleDarkMode` are controlled props (wire them to your own `useDarkMode()`), and `labels` (`toggleDarkMode`, `footer(year)`) carries its two translatable strings - same reasoning as `DarkModeToggle` above, so a sign-in screen's theme can't drift from the rest of the app's. `lang` (the same `Lang` type `LanguageToggle`/`PremiumLogo` use, default `'en'`) threads through to `PremiumLogo` so the wordmark's own tagline follows the visitor's chosen language. `onLangChange` shows the EN/FR toggle next to the dark-mode button when given (omit for an English-only consumer) - a sign-in flow has no navbar, so without this a visitor stuck on the wrong language has no control anywhere on the page to fix it before logging in. Always the Acadian flag for French (no `quebecFlag` opt-in - a per-division preference can't be looked up pre-auth). `AuthError` is the red inline error banner for inside it. |
| `Layout` | The shell every *other* page sits in: brand-neutral background + `<main>` padding. Takes your app's own navbar as the `navbar` prop rather than owning one. |
| `Navbar` + `NAV_TONES` | The navbar's shell: logo, one of three brand-dark tones (`tone`: `black`/`dark`/`steel`, `NAV_TONES` carries the rationale for each), the hi-vis stripe underneath. No nav items of its own - compose it with `DarkModeToggle`, `NotificationBell` and your own buttons via `children`, then hand the result to `Layout`'s `navbar` prop. See its `AllTones` story for the three side by side. `onLogoClick` (optional, e.g. `() => navigate('/')`) makes the logo a real "go home" control instead of purely decorative - a callback rather than an `href`, since this package takes no dependency on any router; omit it to keep the previous non-interactive behavior. See its `ClickableLogo` story. `homeHref` (optional, e.g. `"/"`) pairs with it: the logo renders as a real `<a href>`, so middle-click, Ctrl-click and "Open in new tab" work on it - a plain left-click still calls `onLogoClick` (no reload), while modified clicks fall through to the browser. |
| `UnitField` + `DEFAULT_UNIT_OPTIONS` | A `<select>` that also accepts a value outside its own list - picking "Other…" swaps in a plain text input, with a "back to list" undo. `options` defaults to a common physical-units list but takes any string list, so the same "pick one, or type your own" behavior reuses for other closed-but-extensible lists. `capitalize` (defaults **on**) title-cases the display of every option and the typed-custom value, without changing what's actually stored - pass `false` for a list of abbreviations (`kg`, `ft`, `gal`) that read oddly title-cased. `typeLabel`/`backLabel`/`otherLabel` override the three fixed strings ("Type unit…" placeholder, "Back to list" title, "Other…" option), e.g. for a bilingual consumer. |
| `StatCard` | A small at-a-glance figure - label, optional `icon`, `pmg-figure` value, optional `hint`, colored left edge (`tone="amber"` for a "needs attention" state). `hint` takes a real element, not just a caption string - a `MonthNav`/`WeekNav` period picker replacing the caption in place (see their own `InAStatCard` stories); omit `onClick` when doing this, since a real `<button>` can't contain another interactive control. Renders as a real `<button>` when `onClick` is given, a plain `<div>` otherwise. |
| `NavTile` | A big clickable destination tile for a dashboard's "go here" grid - icon in a tinted square, arrow that slides on hover, a 45deg corner notch and a growing left accent bar. Pass `href` to render it as a real `<a>` (middle-click, Ctrl/Cmd-click and "Open in new tab" work); `onClick` then handles a plain left-click for client-side routing, like `RowLink`'s `onNavigate`. Without `href` it is a button. |
| `Reveal` | Fades a section in, once, the first time it scrolls into view. `motion-safe:` respects `prefers-reduced-motion`; a 1.5s deadman-switch timeout reveals the content anyway if `IntersectionObserver` never fires, so a landing page's copy is never silently invisible. |
| `Eyebrow` | The small uppercase micro-caps label above a marketing section title. `text`, not `children`. `tone`: `red` (default) / `white` (on a dark/solid field) / `amber`. Tones `muted`/`subtle` (neutral grays, for a table column header or a small field label) and `onColor` (white on a red band) cover what apps otherwise hand-write as `pmg-eyebrow text-gray-400 ...`; `as` (`p`/`span`/`div`/`th`) and `className` (layout only - margin, padding, alignment) finish the job. |
| `SectionHead` | A marketing-page section heading: `Eyebrow` + headline + optional subhead, `tone="dark"` for sitting on a solid dark/color field, `center` for a centered layout. |
| `SiteButton` | A landing-page button - distinct from `Button` (which is scoped to app chrome: a dashboard, a form, a table, always on a plain white/dark surface). A marketing page's buttons sit on whatever surface the section around them uses - a plain background, a solid red band, a dark footer - so `variant`: `primary` / `ghost` / `onRed` / `onDark`, the last two inverting so a button never disappears against its own colored section (`Button` has no equivalent, since app chrome never needs it). Always one size (`px-6 py-3`, `Button`'s own `lg`), since a marketing page's CTAs don't need `Button`'s `xs`-`xl` range. Pass `href` and it renders a real `<a>` instead of a `<button>` - right for every button that goes somewhere, since a link can be opened in a new tab and followed by a crawler; add `onNavigate` to hand a plain click to a client-side router (Ctrl/Cmd-click and middle-click still open a new tab). `siteButtonClasses(variant)` returns the same classes for an element that has to look like one but can't be one (a router's own `<Link>`). |
| `FlagCanada` / `FlagAcadian` / `AcadianStar` | Real flag SVGs for a bilingual EN/FR language toggle. Acadian rather than a generic France flag - the correct mark for Maritime Canada's French-speaking community, not a stand-in for "French" in general. `AcadianStar` is just the flag's own gold star, on its own - see `Hero`'s `overlay="acadian"`. |
| `FlagQuebec` | A third flag, opt-in alternative to `FlagAcadian` for the French side of `LanguageToggle` (`quebecFlag` prop) - for a consumer whose French-speaking audience is Quebec rather than Maritime/Acadian. Not used by default: `AuthShell` and every other current consumer show the Acadian flag unconditionally. |
| `LanguageToggle` | The actual EN/FR segmented switch built on the flags above - both languages always visible, the live one filled. Not a single icon that toggles to show only the other language, which is the pattern that makes half a bilingual audience guess which state they're in. Each flag ships at `w-6 h-4.5` - big enough that the Acadian flag's own gold star (the one detail that keeps it from reading as a plain France tricolor) is actually visible, not just present in the SVG. `quebecFlag` swaps in `FlagQuebec` for the French side instead of the default `FlagAcadian`. |
| `Hero` | A full-bleed landing-page hero: eyebrow + headline + subhead, up to two `SiteButton` actions, an optional caption line. `imageSrc` and `videoSrc` are both optional and independent - image alone, video alone (no poster attribute), both (the image becomes the video's poster, and what a `prefers-reduced-motion` visitor gets instead of ever downloading the video), or neither (a plain dark field behind the copy). `overlay`: `"scrim"` (default, plain black, carries the industrial `.pmg-texture` hatch) or `"acadian"` (Acadian blue-to-red with the flag's own gold star blended into the blue side via `mix-blend-screen` - not `overlay`, whose effect flips direction with the base color and would go invisible on the blue half; no `.pmg-texture` here, since the flag gradient is already its own two-color material and gains nothing from a second layer) - from `/design/otoshi`'s hero. `overlayOpacity` (0 to 1, default 0.9) sets how dark the overlay is on its left, text side; the rest of the gradient keeps its proportions (90/70/40 at the default), and below about 0.7 white type can struggle over a light photo. `texture={false}` drops the diagonal hatch from the black scrim. `wedge` (off by default) is Premium's own 45deg brand device - opt in only for a genuinely Premium-branded page, not a sister brand or client site. Never wrapped in `Reveal` anywhere it's used - it's the largest contentful paint on the page. An action takes `href` (a real link, `onClick` then stands in for a plain click) or `onClick` alone. `breadcrumb` sits above the eyebrow and `children` below the caption (a row of `CredentialBadges`), both inside the same text column on the same scrim; `size="compact"` trims the padding for an inner page's hero. |
| `SegmentedControl` | A row of 2-3 mutually-exclusive choices where picking one changes what else the form needs (e.g. Delivery vs. Pickup deciding whether an address field appears) - worth reading at a glance rather than two checkboxes that were really one choice. Generic over its option type; icons optional per option. |
| `ColorField` | A bold solid-color field with the 45deg diagonal bars running through it - "solid blocks of color that command attention" (BRAND.md pg. 16). `color` defaults to Premium's own secondary red, but takes any CSS color: the device (field + bars) is what's brand-specific, not the color itself, so a sister brand gets the same component with its own color rather than a second one. `barsColor` overrides the bars independently of the field - the brand book's own semi-transparent white reads fine on a dark saturated color but not on every color, so a paler or differently-toned field can give the bars their own color instead. Compose content inside with `Eyebrow` (`tone="white"`) and `SiteButton` (`variant="onRed"`). |
| `PortraitFigure` | A team-member/founder photo with a name+role tag cut into its corner at the brand's own 45deg angle. `color` defaults to Premium's secondary red, same as `ColorField` - any CSS color works for a sister brand. |
| `SiteFooter` + `FooterColumn` | The dark marketing-site footer shell: a responsive column grid on Premium Black, a copyright bar below a hairline. Ships the real grid/bar structure (unlike `Navbar`'s empty shell) since that part is genuinely the same across most marketing sites - only the column *content* (which services are listed, contact details, a newsletter form's own state) is composed in via `children`/`FooterColumn`. `columns` (`2`-`5`, default `4`) sets the full-width column count so a 3- or 5-column footer doesn't leave a gap or wrap one column alone; `top` adds a full-width band above the columns (a row of certification badges). |
| `FeatureCard` | An icon (centered in its own slot) + bold title + one line of body copy - the "why us" tile from a landing page's features grid. Pass any react-icons element; its own size/color come along unchanged. `align`: `"left"` (default, stacked) / `"center"` (icon and text all centered) - the second matches OtoshiProposalPage's own "Community" tile layout. |
| `NumberedCard` | A numbered process step ("01 Contact and evaluation"), one corner cut at the brand's 45deg angle. `color` defaults to Premium red and is selectable for a sister brand - its dark-mode figure color is derived from whatever `color` is given via `color-mix()`, so a custom color still gets a readable dark counterpart instead of failing contrast on the dark card ground the way the plain color alone would. |
| `QuoteCard` | A customer quote with the brand's own `.pmg-bracket` corner mark instead of a generic quotation glyph. Render several side by side, not in a carousel - nothing should slide sideways while it's being read. |
| `StatBlock` | One big centered figure with a short label underneath (e.g. "56% / Openness to new ideas") - a headline number a marketing page leads with. Not the dashboard `StatCard` above (left-accented, left-aligned, meant for a data table's summary row) - a different, unrelated component that happens to share the word "stat". `color` defaults to Premium's secondary red. |
| `MediaCard` | A square photo over a title, a colored eyebrow line, and a body line - a program/category tile (e.g. "Adult, Ages 14+, all levels welcomed"). Renders as a real `<button>` with a hover lift when `onClick` is given, a plain non-interactive card otherwise. `href` makes the whole card a real link instead (with `onClick` then standing in for a plain click). `aspect="wide"` swaps the square photo for 16:10, `tag` pins a label to the photo's corner on a red plate cut at 45deg (a service number), `footer` pins a last line to the card's bottom edge (a "Learn more" arrow) so a row of cards lines up. |
| `StatBand` | The row of headline figures under a hero (years of experience, projects, certifications) on Premium Black with the industrial hatch and a MAIN red rule on top. `items`: `{ value, label, highlight?, note? }` - `value` is a string written exactly as it should read ("75+") and never counts up from zero; `highlight` turns a figure hi-vis amber (a figure still to be confirmed, or the one to read first); `note` is a small line under the label. `label` names the band for a screen reader. Wraps from five across to one per row on its own. |
| `CredentialBadges` | Certification and membership marks (UL, FCIA, COR, NFCA) on fixed white plates - a certification mark is never recoloured or knocked out to fit a dark surface. Each mark is named in its alt text and, given `href`, links to the issuing body in a new tab. `size`: `sm` / `md` / `lg`; `bordered` adds a hairline for a white or light-grey surface. |
| `PhotoTile` | A project photograph that fills its grid cell, caption on a black gradient rising from the bottom (amber `eyebrow` + `title`). `size="feature"` spans two columns and two rows from `md` up; the grid sets the row height. `href` makes it a link (`onClick` then stands in for a plain click). |
| `PostCard` | A blog post in a listing: photo (or a hatched placeholder when there is none yet), category, title, excerpt, then `<time>` and reading time pinned to the bottom edge. Only the title is the link, its hit area stretched over the card, so a screen reader hears one link named after the post. `date` is the machine-readable date and `dateLabel`/`readTime` come already worded in the reader's language; `onNavigate` takes a plain click for a client-side router; `titleAs` sets the heading level. |
| `Avatar` | Initials-only avatar (no photo upload exists anywhere yet) - `fullName`, `size`. `color` overrides the default Steel Grey fill, e.g. to give each person a stable distinct color. |
| `ConfirmDialog` | A centered icon + title + message + confirm/cancel pair, composed on top of `Modal` rather than reimplementing its overlay/Escape-key handling. `tone`: `danger` (default, MAIN red) / `caution` (amber). Most apps here still compose confirmations from `Modal` directly per-flow (see `timesheet-payroll-system/frontend/BRAND.md`'s "what is intentionally not here") - this is for a consumer that wants the packaged shape instead. Pass `actions` (an array of `{label, onClick, variant}`) to replace the default confirm/cancel pair entirely, for a flow that needs a different button count or wording ("Save draft" / "Discard" / "Cancel"). |
| `LoginForm` | The standalone sign-in screen content (render it inside your own `AuthShell`). Email + password, plain state (no form library). Presentational only - `onLogin(email, password)` does the real API call and resolves/rejects (a rejection's message displays as-is, falling back to `labels.loginFailed`). A rejection shaped like a transient 502/503/504 (a numeric `status`, or axios's `response.status`) is retried once, silently, before surfacing - this specifically papers over a dev server's own cold-start race, where the very first request after `npm run dev` can hit a backend that hasn't finished binding yet; any other rejection (wrong credentials included) surfaces immediately, with no retry. `labels.trailer` is an optional line below the form (e.g. "Having trouble? Contact your system administrator.") - omit it to show nothing. Every string is a prop, including for a bilingual consumer. |
| `MfaCodeVerifyForm` | The standalone "enter your 2FA code" screen content (render it inside your own `AuthShell`). Six-slot code display over a single real input, so paste/autofill/the numeric keypad keep working. Presentational only - `onVerify(code)` does the real API call and resolves/rejects (a rejection's `message` displays as-is, falling back to `labels.invalidCode`); `onBackToSignIn` handles navigating away. Every string is a prop (`labels`), including for a bilingual consumer. |
| `MfaSetupPanel` | The "turn two-factor on/off" panel for a person's own profile page: idle → scanning (QR + manual-entry fallback + confirm code) → done, or an already-enabled state with its own disable-confirm step. Built on `FieldGroup` + `StatusBadge`. Presentational only - `onStartSetup`/`onConfirmCode`/`onDisable` each do the real API call (and their own local state update - e.g. marking the account enabled - since that state lives in the host app's own auth context); a rejection's `message` displays, falling back to the matching `labels.*Failed`/`labels.invalidCode`. `enabled`/`mandatory` are read from the host's own login/me response. |
| `AdminDisableMfaDialog` | An admin disabling MFA on someone ELSE's account (lost device, etc.) - `ConfirmDialog` underneath, pre-wired with the `caution` tone and a loading state. Presentational only - `onConfirm` does the real API call, its own state update, and its own success toast; a rejection is swallowed here (the host already surfaced it) and just keeps the dialog open so the admin can retry. `labels.title` is a function of the target person's name. |
| `AnnouncementGate` | Blocks the app while the signed-in user owes someone an answer - a centered, undismissable overlay (no close button, no Escape, no backdrop click) with sender byline, queue-position dots when more than one is pending, an optional submission-summary card (`queue[i].submission_summary`, e.g. a timesheet's own hours for that day - omit entirely for a consumer with no such concept), the message, an optional reply textarea, and an amber "you can't leave yet" notice. Presentational only - `queue` is the host's own, kept fresh however it likes (polling, a query library's refetch); `onRespond(id, reply)` does the real API call and resolves/rejects (a rejection's message displays, falling back to `labels.sendError`). Mount once near the app's root, inside whatever gates render until the user is authenticated. |
| `SendMessageModal` | Compose a message that will block each recipient's app until they answer (pairs with `AnnouncementGate` on their side) - title, message, and a two-option "just needs to see it" vs "needs a written reply" picker (radio-style, not a checkbox, since each option describes only itself). Shows a "To" field (joined `recipientNames`, or a plain count from `labels.recipientCount` when omitted) and a live character counter on both fields. Presentational only - `onSend({title, message, requiresReply})` does the real API call and resolves/rejects (a rejection's message displays, falling back to `labels.sendError`); on success this toasts `labels.sentToast` itself (via this package's own `useToast`) and calls the optional `onSent` before `onClose`. |
| `ConversationThread` | A single back-and-forth message thread - fetches (and polls, `pollIntervalMs`) its own messages via `fetchFn`, renders every turn as a bubble (read receipts via `Ticks` when a message carries `read`), and a composer (`onSend`, Enter-to-send/Shift+Enter-for-newline, 2000-char cap). `onMarkRead` is called on mount and whenever a poll brings new messages while the tab is actually focused/visible - a mark-read that can't fire because the tab is hidden isn't dropped, it retries the next time the tab regains focus. `disabled` hides the composer and shows `disabledMessage` instead, for a closed/withdrawn conversation. Knows nothing about broadcasts, recipients, or routing - see `BroadcastInbox` for the layer that composes several of these. Also exports the `ChatMessage`/`ChatRecipient`/`ChatBroadcast` types it and `BroadcastInbox` share. |
| `BroadcastInbox` | One message sent to many recipients, with one shared conversation that everyone involved reads and writes - the Sent/Received inbox pattern both apps use for admin-to-employee messaging. Sent tab (omit `fetchSent`/set `canSendMessages={false}` for a consumer with no send capability) shows each broadcast's root message, who it went to, and a waiting/needs-reply/answered/closed status pill; Received tab shows the same conversation from the recipient's side. `canManageBroadcast(broadcast)` gates a specific broadcast's close/delete controls (e.g. "my own" vs. "every division's" for an admin), not an all-or-nothing prop. Compact list with a search box (subject and person names), status filter (needs reply / waiting / answered / closed), date range, a person filter with autocomplete, and unread-only. Clicking a row calls `onOpen(broadcastId)` - the app routes to its own `BroadcastDetail` screen. Filtering runs on the lists already loaded, no extra requests. The tab the inbox was on is remembered while a conversation is open, so coming back to the list lands on it (Feedback stays Feedback). The Feedback tab number is the unread feedback, not the total, and a conversation with something new shows a red dot named by `unreadMarkLabel`. Presentational only - `onSendToThread`/`onMarkThreadRead`/`onClose`/`onDelete` each do the real API call. |
| `BroadcastDetail` | One conversation on its own screen: back button (`onBack`), the root message, every recipient's thread (Sent) or the viewer's thread (Received), close/stop-asking and delete controls gated by `canManageBroadcast`. Finds `broadcastId` in the same `fetchSent`/`fetchReceived` lists the inbox uses, so a deep link or refresh works without a per-id endpoint; shows `notFoundLabel` when the id is in neither. |
| `NewsTicker` | A continuously-scrolling marquee of headlines (an intranet home page's "Latest News" strip) - the list repeats several times back to back for a seamless loop, and the loop pauses on hover so a headline holds still long enough to read or click. `important` items get a solid red pill instead of plain text. An item's optional `href` renders it as a real link (opened in a new tab) instead of a plain button; `onItemClick` still fires alongside it if given, e.g. for click tracking. |
| `FileDropzone` | A drag-or-click file picker - dropping a file and clicking through to the native file dialog both feed the same `onFiles(File[])` callback, so a consumer never branches on how the file arrived. `maxSizeMB` drops oversized files from that callback and names them in an inline error instead of silently handing them to the caller. |
| `FilePill` | A picked-but-not-yet-uploaded file in a list under `FileDropzone` - name plus a remove control, nothing else. |
| `ExcelColumnMapper` | Reads an Excel file (the caller still picks it - a `File` prop, same as it would via `FileDropzone` or a plain input) and shows a modal mapping each of its columns to one of `fields` (`{key, label}[]`), letting the user correct the guess before confirming. Guessing is layered: the caller's own `guessField(header)` (domain synonyms/other languages this package can't know) runs first; whatever it leaves unmapped falls through to this component's own plain exact-or-partial match against a field's `label`. Knows nothing about what the rows are FOR - `onConfirm(rows, mapping)` hands back `XLSX.utils.sheet_to_json`'s own row shape plus the final header-to-field-key mapping, and the caller does the rest (create records, look up ids, whatever its own domain needs). `requiredFields` (key list) disables Confirm until each is mapped to some column - for anything more than that (e.g. "mapped OR picked from an external fallback field this component doesn't know about"), `onMappingChange` exposes the live mapping so the caller can compute its own extra condition and pass it back via `confirmDisabled`. Every string is a prop, including for a bilingual consumer. Each row's dropdown is a search-then-select picker, not a plain `<select>` - useful once `fields` gets long - and a field already assigned to one column drops out of every other column's list, so the same field can never end up double-mapped; the initial guess pass applies the same rule (first match keeps it, a later column guessing the same field falls back to unmapped). |
| `AttachmentTile` | A collapsible row for one already-uploaded file - an icon in the color of the file's kind, name/size, an optional download action, and a preview body, open by default (`defaultExpanded={false}` starts it closed; `onExpandedChange(open)` reports each open/close, e.g. to fetch a preview only the first time it is opened). The kind comes from `attachmentKind(name, type)` (also exported): the extension first (zip/rar/7z → archive, amber; PDF → brand red; Word → blue; Excel/CSV → green; PowerPoint → orange; image → violet; video → pink; audio → sky; anything else → grey), then `type`. `FileBrowser`'s file rows use the same icons and colors. Pass `previewUrl` for a real image preview; `pdf`/`other` fall back to a placeholder body, since rendering an actual PDF needs a viewer library this package deliberately doesn't bundle. `children` replaces the preview body (a real PDF viewer, a loading block, an error note); `actions` adds controls after the download button; `downloadLabel`/`noPreviewLabel` override the two fixed strings for a bilingual consumer. |
| `FileBrowser` | A browser of folders and files for one place (a project's attachments, say): folders inside folders with the path back to the top, files or whole folders dropped or picked, images and PDFs previewed in place, rename, move, delete, and a ZIP of a folder or of everything. It holds no data: the app passes the folder on screen as `listing` (its `folders`, `files`, `crumbs`, `readOnly`, `canUpload`) and does every call through the function props (`onOpenFolder`, `onUploadBatch`, `getFile`, `getZip`, `createFolder`, `rename`, `move`, `remove`, `loadFolderTree`, `folderSummary`, then `onChanged`), so it works over any storage. A folder or file marked `readOnly`/without `canEdit` offers nothing to change. Each file row's icon and color follow its kind, as in `AttachmentTile`. Uploads go in batches (`batchFiles`/`batchMB`) under `maxFileMB` each; `labels` overrides any text, `errorMessage` turns a failed call into the message shown. |
| `SearchPicker` | A search-then-select combobox - a plain text box until focused, then a grouped/filterable dropdown, collapsing to a selected-value chip (with its own clear button) once something's picked. Controlled (`value`/`onChange`), unlike the intranet proposal's original uncontrolled version, so a consumer can reset or sync it with form state the same way every other picker in this package already works. The shape behind "find and pick one" generally - a project search, an employee picker, a vendor picker - that `SearchInput` above doesn't cover (no dropdown, no groups, no selection state). |
| `AddressAutocomplete` + `searchAddress` | A plain `.input-field` input backed by free OpenStreetMap/Nominatim search - type an address, pick a suggestion, the field fills with a clean single-line address (no Google Places API key/billing). Renders its own suggestions dropdown and the attribution line Nominatim's usage policy requires; no label of its own, compose it inside a consumer's own field wrapper. `searchAddress(query, {countryCodes, userAgent, limit})` is also exported standalone - `countryCodes` (e.g. `"ca"`) restricts results, `userAgent` identifies the calling app (both optional; browsers block a fetch call from actually setting the User-Agent header and send the page's Referer instead, which the policy also accepts). Self-rate-limits to Nominatim's 1 request/second cap internally, so a consumer's own debounce doesn't have to be tuned around it. `searchingLabel`/`attributionLabel` override the two fixed strings, e.g. for a bilingual consumer. Ported from `otoshi-landingpage`'s own `AddressAutocomplete`/`nominatim.ts` (itself from `Reel-FishR-React-Native`), generalized here: that original hardcoded `countrycodes=ca` and one app's own User-Agent and autofilled a registration form's separate City/Province/Postal Code fields from the suggestion's structured fields - this version leaves country/User-Agent to the caller and returns the full `AddressSuggestion` (`street`/`city`/`province`/`postalCode`/`lat`/`lng`/`countryCode`) for the caller to use however its own form is shaped, since `timesheet-payroll-system`/`pmg-intranet`'s address fields are a single free-text line (or two), not four structured ones. |
| `RichTextEditor` + `RichTextContent` | A contentEditable rich text field - `value`/`onChange` over a stored HTML string, pasted-screenshot support, YouTube embeds, and a "full editor" expanded modal; `RichTextContent` is its read-only counterpart. Ported from `pmg-intranet`'s News/Knowledge Base/Documents/Events authoring field. Formatting goes through `document.execCommand` (`RichTextToolbar`/`useRichTextCommands`, also exported) - deprecated but the only thing that works on a plain contentEditable without pulling in a full editor engine (TipTap/Lexical). A pasted clipboard image over 300KB is downscaled (capped at 1600px on its longest side) and re-encoded as JPEG before it ever becomes part of the document (`readPastedImage`, also exported) - a raw screenshot commonly carries full monitor resolution and lossless PNG encoding, neither of which the editor ever displays at more than a few hundred px wide, and left uncompressed a single pasted image can balloon that one record's stored HTML - and therefore the whole list endpoint's payload, since every record's full body ships on every list fetch - by megabytes; a smaller paste passes through untouched, preserving its original format/transparency. It then becomes a real resizable `<img>` with drag-handles and hover-revealed delete/align (left/center/right) controls; a YouTube URL is stored only as `<div data-youtube="ID">` (never a stored `<iframe>`) and expanded into a real `youtube-nocookie.com` embed only at render time, by `renderRichTextHtml`/`RichTextContent`, after DOMPurify sanitization has already stripped every iframe the raw HTML could have carried - the only iframe that can ever appear is one this package built itself from a revalidated 11-character video id. An image or video's hover `×` button removes it via `removeWrapUndoably`, not a bare `.remove()`: a raw DOM mutation is invisible to a contentEditable's native undo stack, so it drives `execCommand('delete')` the way a real Backspace would, falling back to a one-shot manual Ctrl+Z when that can't finish the job on its own (a video's trailing caret-placeholder div absorbs the first native Backspace the way two real keypresses, but not one synthetic one, can get past). Sanitization (`sanitizeRichText`/`sanitizePastedHtml`) is display-time only - a consumer's own backend should mirror the same allow-list on write, the same two-layer pattern `pmg-intranet` itself uses. Relies on a consumer's own `.input-field`/`.btn-primary` global CSS, same convention as `PasswordInput`/`AddressAutocomplete` above. Also exports `htmlToPlainText` (a line-broken plain-text preview, e.g. for a list card), `isHtmlEmpty`, `looksLikeHtml`, `ensureBlockWrapped`, `parseYouTubeId`, `youTubeEmbedUrl` (builds the `youtube-nocookie.com` URL from a video id), `YOUTUBE_ID_RE` (the regex `parseYouTubeId` matches against), and the lower-level image/YouTube DOM helpers for a consumer building a custom variant instead of using `RichTextEditor` as-is: `buildResizableImageNode`/`reattachResizeHandles`/`attachHandlesToWrap`/`stripResizeHandles` (the resizable-image wrapper and its drag-handles), `IMAGE_ALIGNMENTS`/`imageMarginForAlign`/`syncImageSizeDatasets` (the left/center/right alignment styles and the `data-*` attributes that persist an image's chosen size/alignment into the stored HTML), `RESIZE_HANDLE_CONFIGS` (the four corner/edge handle positions and cursors), `buildYouTubeNode`/`hydrateYouTubeNodes`/`stripYouTubePreviews`/`removeWrapUndoably`, `YOUTUBE_ALIGNMENTS` (the YouTube embed's own alignment styles, kept separate from `IMAGE_ALIGNMENTS` since the embed wrapper's markup differs from an image's), and `normalizeAutoInkColors` (rewrites a literal black/white font color, however it was authored, into a theme-adaptive CSS class instead - so text colored black under light mode doesn't disappear against the editor's dark-mode background). |
| `PhoneCountrySelect` | Drop-in `countrySelectComponent` for `react-phone-number-input`'s `<PhoneInput>` - replaces its default bare `<select>`, whose native popup can't be themed, capped in height, or forced to always open downward (a real problem for a ~240-country list in dark mode). Renders the same option list as an ordinary positioned panel instead, portaled to `<body>` since a `PhoneInput`'s own container is typically `overflow:hidden` (to clip the flag+input into one rounded pill), which would silently clip this panel to zero height too if it stayed in that subtree. Has no real dependency on `react-phone-number-input` itself - it only needs the `value`/`onChange`/`options`/`iconComponent` shape that library already supplies to any custom `countrySelectComponent` (`react-phone-number-input` is a devDependency of this package purely to drive its own Storybook demo). Pair with the `.phone-input-field`/`.PhoneInputCountry`/`.PhoneInputInput` classes (shipped in this package's `styles.css`, same place `.input-field`/`.btn-primary` live) to skin `react-phone-number-input`'s own generated markup so it matches every other field here. |

`Avatar`, `ConfirmDialog`, `NewsTicker`, `FileDropzone`, `FilePill`, `AttachmentTile`, and `SearchPicker`
came from `timesheet-payroll-system/frontend/src/pages/design/IntranetProposalsPage.tsx` (and its shared
`shared.tsx`) - a design proposal, not that app's real code, which is why they weren't caught in the
sweep the paragraph below describes. `AttachmentTile` is a simplified stand-in for the proposal's
own mock: the real app's equivalent (`components/shared/AttachmentGrid.jsx`) renders actual
image/PDF previews from a fetched blob URL, which needs live data this package can't carry.

Also exported: `useOutsideClick` (closes a menu/dropdown on an outside mousedown),
`useDarkMode` (reads/toggles `html.dark`, persists the choice to `localStorage` - pair it with
`DarkModeToggle` for the actual button), and `usePrefersReducedMotion` (the hook `Reveal` itself
uses, exported in case a consumer needs the raw value for something other than a reveal).

Also exported: `useCopyToClipboard(resetMs = 2000)` - returns `[copied, copy, reset]`; `copied`
flips to `true` for `resetMs` after a successful `copy(text)` call, so a "Copy" button can swap to
a checkmark briefly without managing its own timer (built on the `copyToClipboard` below).
`useScrollToError<T>(trigger: boolean)` returns a ref that scrolls itself into view the moment
`trigger` becomes truthy - wire it to a form's error banner so a validation failure is visible even
when the submit button lives far from where the error renders. `useGoBack(fallback)` /
`useLeaveTo()` / `useHistoryTracker()` (mount `useHistoryTracker` once inside the router) fix the
two wrong ways a "back" button gets written: `navigate(path)` pushes a new entry and can loop
forever between two pages, `navigate(-1)` alone walks straight out of the app when there's no
earlier entry of this app's own (a bookmark, a deep link, a new tab) - these step back through real
history when there is one, and only synthesize a destination when there isn't; `useLeaveTo` also
skips pushing a duplicate entry when the page behind is already the target. This package's first
dependency on `react-router-dom` (a peer dependency, `^6` or `^7` - both consuming apps are
already on one or the other); every other component here deliberately has none (see `Navbar`'s
`onLogoClick` callback above).

Also exported, not a component: `copyToClipboard(text)` - the modern Clipboard API, falling back
to a legacy textarea/`execCommand('copy')` dance for iOS Safari and older browsers (what
`useCopyToClipboard` above is built on). `initials(name)` - first + LAST word's initial (not the
first two words - "John Robert Smith" is `"JS"`, not `"JR"`), a single word's first two characters
for a mononym, `'?'` for an empty/null/undefined name; `Avatar` uses this internally. `formatPhone`/
`toE164` wrap `react-phone-number-input` (promoted to a real dependency of this package for these
two) to display a stored number in national format ("(506) 898-4607") or normalize it to E.164
("+15068984607") for a `PhoneInput`'s own `value` - both default to `'CA'` but take a second
`defaultCountry` argument for anyone else. `uniqueValues(items, pick)` / `uniqueEntities(items,
pick)` are the shared helpers behind a faceted filter panel's own option list (`FilterRow`'s
`options`, above): `uniqueValues` dedupes/sorts the plain string(s) `pick(item)` returns per item
(Role, Status); `uniqueEntities` does the same for `{id, name}` pairs, keyed by id since a display
name can repeat across scopes (Division, Company) - an item missing either `id` or `name` is
skipped entirely, rather than appearing as a filter pill with a blank label. Both re-derive their
option list from whichever rows are currently visible given every OTHER active filter, never a
fixed global list of everything that could ever exist.

Also exported, not a component: `resolveImportRow`/`diffForImportUpdate`/`importedHeaderSet`
(`ImportFieldSpec` is the matching type) - the shared mechanism behind every app's own "Import
from Excel" flow. `resolveImportRow(row, headers, spec)` reads each field from whichever of its
configured header names is actually present in that file (so a sibling app's own export, with its
own header names for the same data, still imports), and the result only *includes* a field when
its header exists somewhere in the file at all - a header that's present with a blank cell resolves
to `''`, while a header absent from the file entirely is left out of the result completely.
`diffForImportUpdate(incoming, current)` then compares that resolved row against an existing
record and returns only the keys that actually changed, so re-importing someone unchanged is a
no-op write and a deliberately blanked cell (an included `''`) still clears that field, rather than
being indistinguishable from "this column isn't in the file". Pulled out of
`timesheet-payroll-system`'s Employees bulk-import and `pmg-intranet`'s Directory bulk-import,
which had each grown their own slightly-different version of this; fields needing more than a
plain value comparison (resolving a spreadsheet name to a local id, parsing an Excel date cell)
stay hand-written in each consumer, since neither is something a generic string-diff can do.

Also exported: `runMultiPassImport(rows, processRow, onStuck)`. A row can reference another row in
the same file that hasn't been created yet - an employee's Manager column naming someone further
down the same sheet - and since row order in a spreadsheet isn't meaningful, that can't be solved
with one top-to-bottom pass. `processRow(row)` is the caller's own per-entity logic (resolve the
row, maybe actually call `create()`/`update()`) and returns `{ retry: true }` for a row whose
dependency isn't resolved yet instead of a final outcome; this function keeps re-calling it for
whatever's still pending, in file order, until a full pass resolves nothing new, then reports
`onStuck(row)` for whatever's left (a genuine circular reference, or the referenced row having
failed for an unrelated reason) and stops, so it can never loop forever. It knows nothing about
what a "row" or "outcome" actually is - a resolved dependency becoming available to a later call
(typically a closed-over `Map` from name to id that a successful `create()` populates) is entirely
the caller's own responsibility - which is what makes it reusable for any entity's bulk import, not
just employees. Also pulled out of the same two apps' bulk-import flows, which had each hand-rolled
their own version of this exact retry loop.

That's every component from `timesheet-payroll-system/frontend/src/components/shared/` and its
top-level `components/` that's actually app-agnostic (checked both directories end to end, not
just the ones that seemed likely) - plus `StatCard` and `NavTile`, which weren't in either
directory: both lived inline in `DashboardPage.tsx`'s own JSX rather than as extracted
components, which is exactly why they were missed on the first pass. Worth remembering next
time: a reusable pattern can be hiding inside a *page* file, not just the components folders.

What's left in that repo and staying there, because it's tied to one app's specific data model
or APIs rather than being a UI pattern: `ProjectSearch` (searches `Project[]` from that repo's
own API types), `RoleBadge` and `TimesheetStatusBadge` (hardcode that app's specific role/status
vocabularies onto the generic `StatusBadge`/`StatusDot` primitives already in this package - the
*shape* `RoleBadge` and its `ROLE_COLORS` ramp use, an ordered lookup with a safe fallback, is
what became `RankBadge` above; the five actual roles and their exact colors stay in that repo,
since another project reusing `RankBadge` almost certainly has its own levels, not these five),
`TaskBreakdownEditor` and `CatalogueEntryModal` (both keyed to that app's task/catalogue data
model), and `UnlinkedEmployeesModal` (wired to that app's own employees/divisions API). The rows
*inside* `Navbar`'s notification bell/pending-review/messages dropdowns are the same story - only
the shell they share was generalizable, see `NotificationBell` above.

**Update**: `AnnouncementGate` and `SendMessageModal` *did* move into this package after all (see
their own rows above) - both apps' versions turned out to differ only in how complete each one was
(queue-position dots, a submission-summary card, a "To" field, per-field counters), not in
anything that needed their own API shape baked in; each host still wires its own `onRespond`/
`onSend`. `TimesheetStatusBadge` stays in that repo (its status vocabulary is still app-specific)
but now calls this package's `StatusBadge` with its new `dot` prop internally, instead of
hand-rolling the same dot-plus-pill markup `StatusBadge` already drew elsewhere.

`OverviewPage.tsx`'s own richer stat-card had an `icon` and an action slot for a `MonthNav`/
`WeekNav` that this package's `StatCard` didn't - both now ported (`icon` prop, `hint` widened to
accept a real element, not just a caption string; see `MonthNav`/`WeekNav`'s own `InAStatCard`
stories for the actual composition). Still not ported: the `size="lg"` variant and the separate
"needs your attention" render path - flagging those here so they don't need re-discovering.

`PageHeader`'s first version was ported from `components/shared/PageHeader.tsx` - a plain flat
title bar with no visual relation to any real screen. Turned out that file is dead code, imported
nowhere in the app; the header every real page actually opens with (a red `.pmg-field`/`.pmg-bars`
band with a back-link above the title) is copy-pasted inline across ~25 page files instead. Rewrote
`PageHeader` from scratch against that real, load-bearing markup. Lesson to add to the running
list above: grep for whether a "shared" component is actually imported anywhere before trusting its
name - an unused file can look exactly as canonical as a real one.

`Navbar`'s `tone` prop was always real, but neither of its stories drove it through Storybook's
Controls - both used a plain `render: () => (...)` with `tone` hardcoded (or looped over) inside,
which shows the auto-generated control with no wiring to make it do anything. Fixed by giving
`FullyComposed` a `render: (args) => (...)` and an `args: { tone: 'black' }`, so the Controls
panel's `tone` select actually re-renders the story - a story using `render` bypasses `args`-driven
controls entirely unless it explicitly reads from `args` itself, worth checking on any other
`render`-based story that looks like it should have a working control and doesn't.

A real, reproducible bug (not a story artifact) found by actually opening `OverflowMenu` in
Storybook's own manager UI, not just the isolated `iframe.html` preview this package's own testing
had exclusively used up to that point: its wrapping `<div className="relative">` is a bare block
element, which stretches to its *parent's* full width unless that parent happens to be a flex or
inline-block context - true every time this ships composed inside a real toolbar row, which is
exactly why it was never caught there. The dropdown's `right-0` then anchors to that stretched
div's edge, not the small trigger button's, and can land the menu anywhere from "roughly right" to
"floating disconnected in the far corner of the screen" depending on how wide the surrounding
non-flex context happens to be. Fixed by adding `inline-block` alongside `relative`, and audited
every other component with the same trigger-button-plus-absolutely-positioned-dropdown shape for
the same latent bug: `MonthNav`, `WeekNav` and `NotificationBell` all had it too, all fixed the
same way. Lesson: a Storybook check that only ever uses `iframe.html` directly skips exactly the
layout context (the manager's own non-flex canvas wrapper) this bug needed to surface in.

`LanguageToggle` had the identical `flex`-not-`inline-flex` bug - missed in the original pass since
that audit only checked components with an absolutely-positioned dropdown, and `LanguageToggle`
has none; it stretched to its parent's full width the same way regardless. Broadened the check
this time to any bare block-level root wrapper on a component meant to render as a compact,
inline-sized control (not just ones with a popup) - audited every remaining component in the
package against that wider net and confirmed nothing else was missed.

The `inline-block` fix above corrects the dropdown's *width*, but a `right-0`-anchored menu still
assumes there's room to its *left* - a trigger sitting at the left edge of its own container (as
`OverflowMenu`'s own bare `Default` story did) pushes the menu off-screen regardless. Added `align`
(`"right"` default / `"left"`) to fix that directly, the same prop `WeekNav` already had for the
identical reason - and fixed the `Default` story itself to place its trigger somewhere `align="right"`
actually suits (the right side of a row), with a new `AlignLeft` story for the other case instead of
leaving the default story position-dependent on which side of the canvas it happened to render near.

Two stories turned out to be confusing rather than broken. `Pagination`'s `SinglePage` story
rendered nothing at all - correct (it hides itself at 1 page with no `children`, exactly as
documented), but with no caption saying so it read as a broken story; added one, plus a
`SinglePageWithChildren` story showing the one case that still renders something.
`StatusDot`'s `Presence` story pinned the dot to a bare grey circle, easy to miss at that size
against no other visual weight; swapped in an initials avatar so the "attached to a person" idea
in its own doc comment is actually visible in the story, not just described by it.

`Eyebrow`, `FormLabel` and `FilterLabel` were all renamed `children` -> `text`, the same fix
`Alert` got earlier - checked every real usage of all three first, and every one of them passed a
single plain label string, never a composition. `Button` stayed `children` on purpose: unlike
those four, its content routinely mixes an icon with a label, so it keeps the same real slot every
native `<button>` and every other button component already gives it. `Button` also gained an `xs`
size (a compact padding/text pair actually used app-wide for an inline action beside other chips,
not invented) and, on request, `lg`/`xl` - `lg` matches `SiteButton`'s own real hero-CTA size,
`xl` is one more step extrapolated from the existing scale, flagged in its own comment as not
matched against anything real the way every other size here is.

`PageHeader`'s `actions` row and `OverflowMenu`'s dropdown width were both fixed after a mobile
responsiveness sweep of the real app turned up the same two bugs there first (~16 page files each
had a `shrink-0` flex row with no `flex-wrap`, and `OverflowMenu`'s fixed `w-64` overflowed the
left edge on a narrow phone). `shrink-0` is the sharper lesson: it silently defeats `flex-wrap` on
the very same element, since it disables the shrink flexbox needs to size that element below its
own unwrapped content width in the first place - `flex-wrap` alone is not enough, check for
`shrink-0` sitting right next to it.

One fix applied while porting `NavTile`: its hover state referenced `border-brand-500` /
`text-brand-500`, both instances of the named `brand.*` Tailwind color keys documented above as
not compiling - a latent no-op in the source app, most likely unnoticed there because the rest of
the hover state (the shadow, the lift, the icon color, the corner notch) still fired. Ported here
as the working `border-(--premium-red)` / `text-(--premium-red)` instead.

`LanguageToggle`, `Hero` and `SegmentedControl` came from a second pass over
`LandingProposalPage.tsx` and `PurchaseOrderFormPage.tsx` after the first pass missed them
(`Flags` alone had shipped with a rough placeholder toggle demo in its story instead of the real
segmented-control design actually used in the proposal - now corrected, see `LanguageToggle`
itself). Worth remembering alongside the `StatCard`/`NavTile` note above: a genuinely reusable
control can be sitting inside a live app form (`SegmentedControl` was the purchase order form's
fulfillment-method picker), not just a components folder or a design proposal page.

`FeatureCard`, `NumberedCard`, `QuoteCard`, `StatBlock` and `MediaCard` came from a pass over
`LandingProposalPage.tsx`'s Why/Process/Reviews sections and `OtoshiProposalPage.tsx`'s stat
block and Programs grid - four different card shapes that were each already generic (icon+copy,
numbered step, quote, photo tile), just never pulled out of the page files they were written
inline in. Same lesson as `StatCard`/`NavTile` above, a third time now: check the page files, not
just a components folder, before concluding something isn't reusable yet.

`RankBadge` originally required a full hand-written `styles` map every time - even for the common
case of just wanting the app's own on-brand ramp applied to a new ordered list. Added `levels`
(ordered values, no classes to write) as the default path, `styles` staying for full manual
control; `StatusBadge` gained an optional `style` passthrough so `RankBadge`'s filled top step
could use an arbitrary `color`, not just a Tailwind class. Caught one real bug in the ramp-
spreading logic itself while adding tests for it: for exactly the common case (5 or fewer levels,
matching the app's own real ramp), the step-spreading formula was stretching to use the outline
ramp's own extra step (added to support more than 5 levels) instead of mapping each level to the
next step in order, giving a middle level the WRONG weight compared to the real ramp it's meant to
match exactly. Fixed by using each predefined step directly whenever there are few enough levels
to have one each, and only interpolating across the fixed set for a `levels` list longer than
that.

Building a live component catalog (a branded docs site, not just Storybook) surfaced a batch of
real gaps and bugs, since every demo now runs as the actual installed component instead of being
eyeballed one story at a time:

- `Button` had no `inline-flex`/`items-center` of its own - Tailwind's preflight sets `svg {
  display: block }`, so an icon passed via `children` (its own real composition slot, see above)
  stacked above the label instead of sitting beside it. Every other button-shaped component here
  already carried its own flex layout for the same reason; `Button` just hadn't needed one until
  an icon+label demo actually exercised it. Added `onColor` at the same time - a white pill for
  app chrome that itself sits on a solid colored field (`PageHeader`'s own `actions` slot), which
  every real instance had to hand-roll the same shape for otherwise.
- `NavTile`'s arrow stayed grey on hover in dark mode: `dark:text-gray-600` and
  `group-hover:text-(--premium-red)` are two single-variant utilities with equal specificity, and
  Tailwind's dark: rule happened to sort after group-hover:'s in the sheet - a `dark:group-hover:`
  compound variant is what actually wins that tie, not stacking two plain variants and hoping the
  cascade favors the one you want.
- `MediaCard`'s title had no `wrap-break-word` - a single long word (no space to wrap at)
  overflowed a narrow grid column instead of wrapping, invisibly, since the card's own
  `overflow-hidden` (needed to clip the image's rounded corners) silently clipped that overflow
  instead of showing it.
- `StatCard`'s `overflow-hidden` (there to clip its own accent bar flush with the rounded corners)
  also clipped any real dropdown composed into it - `MonthNav`/`WeekNav` sitting in `hint` never
  opened visibly. Fixed by rounding the accent bar itself (`rounded-l-xl`) instead of relying on
  the card's overflow to clip it, so the card no longer needs `overflow-hidden` at all. Also
  gained `icon` and widened `hint` to accept a real element - the exact "sibling stat-card with an
  icon and a period-picker action slot" gap this README used to flag as not-yet-ported from
  `OverviewPage.tsx` (see `MonthNav`).
- `StatusBadge` gained `tone` (the four standard colors) - every real use before this was already
  one of the same four `colorClass` strings copied by hand each time.
- `ColorField`/`PageHeader`/`ErrorBoundary` gained independent color overrides (`barsColor`;
  `color`/`barsColor`/`countColor`; `background`/`lineColor`) - the same "sister brand reuses this
  shell with its own palette" reasoning `color` already existed for on `ColorField`, extended to
  the props that were still hardcoded to Premium's own palette on each of these.
- Several stories were reconstructing another real component's exact markup by hand instead of
  composing it: `Navbar`'s own example navbar hand-rolled icon+badge buttons that are just
  `NotificationBell`; `PageHeader`'s detail-page demo hand-rolled the pill that's just
  `StatusBadge`; `MonthNav`/`WeekNav`'s "inside a stat card" demos hand-rolled the card that's
  `StatCard`; both also hand-rolled the page-header band that's just `PageHeader`. All four now
  compose the real component instead - partly a docs-accuracy fix, partly what surfaced the
  `StatCard` overflow bug above in the first place.

**v0.4.0** - a pass over real bugs, perf, and consistency, prompted by actually running a
multi-angle review of the library:
- Fixed real bugs: `WeekNav`'s month quick-jump derived "the current month" from the current
  week's Monday instead of today's real date (wrong on the ~5/7 months where the 1st isn't a
  Monday); `DatePicker`'s `maxDate`/`minDate` chevron-disabling broke across a year boundary;
  `MonthNav.goNext` could call `onChange(undefined)` instead of `null`; `FileDropzone`'s
  `multiple={false}` wasn't enforced on the drag-and-drop path; `SearchInput` fired a spontaneous
  `onChange` shortly after mount when given a non-empty initial value; `ScrollableTable` never
  updated its overflow indicators on a pure resize (no `children` change); `Pagination` showed
  "1–0 of 0" for an empty result set.
- Security: `FileDropzone`'s `accept` only ever limited the native file-picker dialog - a dropped
  file bypassed it entirely, and `maxSizeMB` was the only thing actually enforced. `accept` (by
  extension, exact MIME type, or `type/*` wildcard) is now enforced on both the click-to-browse and
  drag-and-drop paths, with rejected files named in the same inline error `maxSizeMB` already used.
- Performance: `docs/scripts/generate-props.mjs` now runs one TypeScript program across every
  component instead of one fresh program per component (was ~60x the compilation work);
  `tsup.config.ts` now minifies the published bundle; `WeekNav`/`DatePicker`'s calendar-grid math
  and `SearchPicker`'s filtering are memoized instead of recomputing on every render; every
  dropdown-shaped component's shared `useOutsideClick` no longer tears down and re-adds its
  document listener on every render.
- Consistency: `OverflowMenu`, `SearchPicker`, `DatePicker`, `MonthNav`, `WeekNav`, and
  `NotificationBell` had each hand-rolled their own open-state/outside-click/panel-chrome wiring,
  with the panel's z-index/corner-radius/shadow independently drifting between them (z-30 vs z-50,
  `rounded-xl` vs `rounded-2xl`, `shadow-lg`/`xl`/`2xl`) - all six now share a `usePopover` hook and
  a `POPOVER_PANEL` chrome constant. `StatusBadge`'s `warning` tone and `ConfirmDialog`'s `caution`
  tone, meant to be the same brand amber, had drifted a full Tailwind shade apart - now share one
  color constant. `FilterPill`'s active-state fill moved from an inline `style` to a plain
  `bg-(--premium-red)` class - the inline-style workaround this and a few other components use
  exists to get around Tailwind's real "no opacity modifier on a `var()` color" limitation (Known
  caveats, below), which doesn't apply here since this fill has no opacity modifier at all.
- Two breaking renames, both for naming consistency and both unreleased-to-consumers as of this
  writing (safe to make now, not later): `ErrorBoundary`'s color-override props
  `background`/`lineColor` -> `color`/`barsColor` (matches `ColorField`/`PageHeader`'s naming for
  the identical "sister brand overrides the field and its decorative overlay" concept), and
  `StatCard`'s `accent?: 'amber'` -> `tone?: StatCardTone` (matches every other tone-bearing
  component - `StatusBadge`, `Eyebrow`, `ConfirmDialog`).

### Behavior changes to know when updating

- `useToast()` no longer redraws its caller when a toast appears or goes: a component that only calls `toast()` stays
  as it is. Its `toasts` is the list at the moment it is read; a component that shows the toasts uses `useToastList()`.
- `DatePicker` and `TimePicker`: the clear button is a button of its own next to the trigger (with a name, "Clear the
  date" / "Clear the time"), no longer inside it. A popover closes when the focus is tabbed out of it.
- `ItemPicker` and `SearchPicker` draw at most 50 options and say how many more there are.
- `ScrollableTable`: the default `maxHeight` is `max(240px, calc(100dvh - 320px))` (the table fills the screen less a
  header, with a floor). Pass `maxHeight` to keep the height a page had before.
- `SiteButtonProps` is a union (a button, or a link with `href`). It can no longer be extended with `interface X
  extends SiteButtonProps`: use `type X = SiteButtonProps & { ... }`.
- `UnitField`: title-cases its options by default (`capitalize`), as it did before a few versions that did not; pass
  `capitalize={false}` to show them as stored.
- `RipplingBulkFillModal`: "Select all" ticks only the people to fill, never somebody Rippling terminated (that
  deactivates the account): those are ticked one by one.
- `ItemPicker`, `TimePicker`, `PhoneCountrySelect`: Escape closes their list only, never the Modal around them.
- `BroadcastPage.nextCursor`: an app that filters a page before handing it over gives the cursor of the page as the
  server sent it, so "load more" moves on even when the filter emptied a page.

- `useDarkMode` no longer stores a choice when it mounts: the page follows the system theme, live, until the person
  toggles it; the toggle stores the choice.
- `usePopoverSide(open, containerRef, preferred)` takes the trigger's container ref.
- `PasswordInput` points its label at the field even without a `name` (a generated id).
- `RecipientPickerModal`, `FeedbackModal`, `SendMessageModal` and the five Rippling modals have built-in English and
  French text: `labels` is optional and only needs what an app says differently.
- `LogoCarousel` (1.5.6): in dark mode the cards are steel grey, as other dark cards, not white; a card without a
  logo shows the name in white.

### Added in 1.10.0

- `BroadcastInbox` (with `chats`) gets a **Surveys** tab of its own, next to Chats and Announcements: a survey
  (`ChatBroadcast.kind === 'survey'`) no longer shows in Announcements' Sent/Received/Unread/Other sent at all -
  it reads out of the exact same `fetchSent`/`fetchReceived`/`fetchDivisionSent` data, filtered by kind, so no new
  fetcher is needed. Surveys has its own Sent/Received (and Other sent, admin-all, with the same Division filter)
  and carries its own unread count, kept out of the Unread tab the way Feedback already is. Opening a survey from
  this tab goes straight to it through its `contextLink`, not through a conversation screen, since a survey never
  has one. New optional strings: `surveysTabLabel`, `noSurveysSentYet`, `noSurveysReceivedYet`,
  `noSurveysOtherSentYet`. Because Sent/Received/Other sent always split by kind now, the Type filter 1.9.1 added
  to Other sent is gone (every list there is already one kind or the other) and the "N of Y conversations" count
  is gone too (the server's total counts both kinds together, which no longer matches a kind-split list) - the
  count now simply reads the list as loaded.

### Added in 1.9.1

- `BroadcastInbox`'s Other sent tab (`fetchDivisionSent`, admin-all only) gets its own two filters, Division and
  Type (message/survey), built from `ChatBroadcast.senderDivision`/`kind` - an admin-all account looking across
  every division's messages can now narrow to one division or one kind instead of scrolling the whole mixed
  list. Both are optional-strings-with-English-fallback, same pattern as the rest of `BroadcastInboxStrings`.
  (The Type filter is gone again as of 1.10.0 - see above.)
- `ConversationThread` shows a WhatsApp-style date divider between messages from different calendar days
  (`todayLabel`/`yesterdayLabel` optional strings, falling back to a formatted date when omitted) - a thread
  spanning more than one day no longer shows only a bare time-of-day on every bubble.

### Added in 1.8.0

- `Hero` `overlayOpacity`: how dark the overlay is on its left, text side, from 0 to 1 (default 0.9, which keeps the
  stock 90% -> 70% -> 40% gradient). The rest of the gradient scales with it. Also dims the Acadian overlay.
- `Hero` `texture`: `false` drops the diagonal hatch from the black scrim. On by default.

### Added in 1.7.0

- `CountUp`: a figure ("75+", "1,200") that counts up from zero the first time it scrolls into view, then reads
  exactly as written. The page's HTML and screen readers always have the final figure, the width does not shift, and
  it simply shows with reduced motion or when there is no number to count ("[000]+").
- `StatBand` `countUp`: counts each figure up, one after the other, when the band comes into view. Off by default.

### Added in 1.6.0

- `QuoteCarousel`: customer quotes (QuoteCards) in a row that scrolls on its own, endlessly. It stops under the
  pointer so a quote can be read still, has a Pause/Play button, and stands still as a centred wrap for people who
  asked for less motion. `secondsPerItem` (default 12) sets the pace.
- `AutoScrollStrip`: the engine under `LogoCarousel` and `QuoteCarousel`, for any other row of cards that should
  scroll on its own: `items`, `renderItem(item, hidden)` (give links in the `hidden` copies `tabIndex={-1}`),
  `itemClassName`, `minItems`, `secondsPerItem`, `labels`.
- The carousel CSS classes are now `.auto-strip-*` (they were `.logo-carousel-*`); `LogoCarousel` looks and moves as
  before.

### Fixed in 1.5.10

- `LogoCarousel`, `DashedAddButton`, `ImageAttachments`: the red border on hover shows in dark mode too (the
  dark-mode border used to win over it).

### Fixed in 1.5.9

- `LogoCarousel`: every card on screen opens its link on click, including the copies that make the loop (they were
  `inert`, so most cards did nothing). The copies stay out of the tab order and hidden from screen readers.

### Added in 1.5.8

- `LogoCarousel`: `logoSize` on an item (`large` or `xlarge`) lets a logo that looks small next to the others (a
  square one, or one with fine print) fill more of its card.

### Added in 1.5.5

- `TeamGrid` and `TeamMemberCard`: a team page's people by group. Each group's title carries the brand bracket and a
  rule; each person is a 4:5 portrait with the red 45-degree corner, the name and the role. Without `photoUrl` the
  portrait is the brand texture with the initials. `headingLevel` fits the group titles to the page's outline.
- `ValueList`: a company's core values as rows, after the Vision · Mission · Values sheet: a red block cut at 45
  degrees with the icon (MAIN and SECONDARY red in turn), the name, what it means and its number. Rows come in one
  after the other on scroll; on hover a row slides, its red block widens, the name and number turn red and a red line
  runs along its base. `numbered={false}` drops the numbers.

### Added in 1.5.4

- `LogoCarousel`: partner or client logos that scroll on their own, endlessly. A card without `logoUrl` shows the
  name; a card with `href` is a link that opens in a new tab. It holds still while the pointer is on the logos or the
  focus on one of their links, has a Pause/Play button (English and French built in, `labels` overrides), and stands
  still as a centred wrap for people who asked for less motion. `secondsPerItem` keeps the speed the same at any list
  length.

### Added in 1.0.0

- `HeroSelect`: a compact filter for the red band, next to `MonthNav`/`WeekNav` with `variant="hero"` (its label always
  shown inside the pill, the real `<select>` underneath, `allLabel` for the no-choice option).

### Added in 0.100.0

- `DayNav`: the day counterpart of `MonthNav` and `WeekNav` (arrows step one day, the date opens a month calendar,
  `days` makes the days without data faint, future days cannot be picked, a Today button).
- `Button` centers its label when it is made wide, and `variant="secondary"` has the corners and weight of the
  primary one.

### Added in 0.99.0

Pieces both apps had drawn by hand, now here (each with its English and French text built in):
`FilterToggleButton`, `RoleBadge`, `ChipToggle`, `RolePicker`, `LoadingState`, `EmptyState`, `CredentialCard`,
`PasswordResultsDialog`, `RateHistoryList`, `MoneyInput`, `SignInEmailsEditor`, `ExtraEmailsInput`, `ChoiceDialog`,
`NavUserMenu`, `NavMobileSettings`, `PersonHeader`, `ImportUpdateDialog`, `UnlinkedAccountsModal`, `TagListInput`,
`DashboardHero`, `ChangePasswordForm`; the hooks `useConfirmDiscard`, `usePopoverSide`, `useDragReorder` (with
`moveItem`); and `nameParts`, `photoSrc`, `downloadBlob`.

### Added in 0.95.0

- `ItemPicker<T>`: a search-then-select combobox over any list of objects. The caller says how an item is matched
  (`matches`), drawn as a row (`renderOption`) and drawn once chosen (`renderSelected`); the open, filter,
  outside-click and clear behaviour is shared. Its three labels default to the current language.
- `ImportResultsCard`, `BulkResultsCard`: the card that lists the result of an import or a bulk action, one row per line
  with a green or red tag and the reason. `BulkResultsCard` names rows through `labelFor(id)`.
- `BulkActionBar`: the fixed bar of a list's selecting mode (count, "select all", cancel, the action).
- `NotificationBell`: `children` may be a function that gets `close`; `badgeTone` (`amber` default, `red`) and `triggerTitle`.
- `SegmentedControl`: `tone="onColor"` for a control that sits on a solid brand band.

### Language: `UiLangProvider`

Wrap the app once and every built-in text follows the language, with no label props to pass:

```tsx
import { UiLangProvider } from '@premiummg/ui';

<UiLangProvider lang={lang}>{/* lang is 'en' or 'fr' */}<App /></UiLangProvider>
```

Without a provider everything stays English, so an app that does not use it is unchanged. A label prop (for
example `Pagination`'s `ofLabel`, `DatePicker`'s `todayLabel`) still overrides the built-in text, and a date-fns
`locale` prop still overrides the one chosen from the language. Covered: `DatePicker`, `MonthNav`, `WeekNav`,
`TimePicker`, `Pagination`, `FormLabel`, `FilterRow`, `StatusDot`, `PasswordInput`, `UnitField`, `ErrorBoundary`,
`ConfirmDialog`, `Modal` (close button), `Toaster`, `OverflowMenu`, `TablePlaceholderRow`, `DarkModeToggle`,
`SearchPicker`, `FileDropzone`, `AttachmentTile`, `ExcelColumnMapper`, `AddressAutocomplete`.

`Modal` also takes `eyebrow` (a small label above the title) and `showClose` (an X at the top right). `UnitField`
shows a blank option while nothing is chosen. (Its options were not title-cased by default for a few versions; they
are again, as before: pass `capitalize={false}` to show them exactly as stored.)
`FormLabel` accepts `children` as well as `text`.

## Develop

```bash
npm install
npm run storybook   # visual dev/catalog at localhost:6006
npm test             # vitest + React Testing Library
npm run typecheck
npm run build        # tsup -> dist/ (ESM + CJS + .d.ts), then copies styles.css + fonts
```

`tailwind.config.js` at the package root is **dev-only** (Storybook), not published - it
exists to compose `tailwind-preset.js` the same way a consuming app will, so Storybook is
also the first place a preset regression would show up.

## Why a preset instead of shipping compiled CSS

`timesheet-payroll-system` and `pmg-intranet` each kept a hand-copied `tailwind.config.js`
manually synced against `BRAND.md` - the exact duplication this package replaces. A preset
composes into each app's own Tailwind build, so JIT still scans real usage (no unused-utility
bloat) and dark mode / arbitrary-value rules keep working exactly like first-party app code.
Font files ship inside the package (`dist/fonts/`) so nothing needs to be copied into a
consuming app's own `public/` folder.

## Known caveats (inherited from BRAND.md - still true here)

- `bg-brand-steel` and the other named `brand.*` color keys **do not compile**. Use the CSS
  custom properties instead: `bg-[var(--premium-steel-grey)]`.
- Never put a Tailwind opacity modifier on a `var()` color (`bg-[var(--premium-red)]/15`
  produces nothing). Use the literal hex instead: `bg-[#E62027]/15`.
- `.pmg-texture`'s opacity is doubled in dark mode (`html.dark .pmg-texture`, in `styles.css`).
  Measured, not assumed: the same 3.5% `currentColor` opacity is an identical ~8-9/255
  luminance step in both themes, but that step reads as present in light mode and as "missing"
  in dark mode, because a small step is far harder to perceive near pure black than near white.
  Every component that uses the texture (`ErrorBoundary`, `AuthShell`, `Navbar`, `Hero`) picks
  this up automatically - nothing to do per-component.
- `.pmg-texture`'s line weight matches `.pmg-bars` (2px line, 12px repeat) rather than the
  original 1px/9px - the two are meant to read as one family (a low-opacity version for sitting
  behind body text, a bold fixed-white version for empty space inside a red field), and 1px read
  as noticeably thinner/weaker than the bars version it's supposed to be a quieter sibling of.

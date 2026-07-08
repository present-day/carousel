# @present-day/carousel — Design

**Date:** 2026-07-08
**Status:** Approved design, pre-implementation

## Summary

A headless React carousel built on native CSS scroll snap. The browser owns the
scroll physics; the library owns state, navigation, and accessibility. Native
scroll-snap events (`scrollsnapchanging` / `scrollsnapchange`) drive
active-slide state where supported, with a small scroll-math fallback
elsewhere. Styling is entirely via `classNames` props — no bundled CSS; scroll
physics use inline styles on the track so the component works with zero
external CSS (the reveal-row pattern).

## Goals

- Tiny, native-first alternative to JS-physics carousels (Swiper, Embla).
- Feels native on mobile because it *is* native — the scroll path has no JS.
- Fully accessible out of the box (WAI-ARIA carousel pattern).
- Same conventions as the rest of the present-day family: headless,
  `classNames`-styled, TypeScript, React 18/19 peer deps only.

## Non-goals (v1)

- Infinite/circular looping (requires slide cloning + scroll teleportation;
  fights the native-first architecture).
- Autoplay.
- Drag-free / momentum mode.
- Framework bindings other than React.

## Package

- Name: `@present-day/carousel`
- Peer deps: `react`, `react-dom` (^18 || ^19). Zero runtime deps.
- Toolchain: bun, tsup, vitest (+ jsdom), biome — mirror reveal-row.
- Layout: `src/`, `playground/`, `docs/`, `dist/`.

## API

Compound components sharing context. Controlled or uncontrolled active slide,
modeled on drawer's `open`/`onOpenChange`:

```tsx
<Carousel
  defaultSlide={0}            // uncontrolled
  slide={index}               // controlled (optional)
  onSlideChange={(i) => …}
  orientation="horizontal"    // 'horizontal' | 'vertical'
  align="start"               // 'start' | 'center' — scroll-snap-align
  classNames={{ root, track, slide }}
>
  <Carousel.Slide>…</Carousel.Slide>
  <Carousel.Slide>…</Carousel.Slide>

  <Carousel.Markers
    classNames={{ list, marker, markerActive }}
    renderMarker={(i, active) => <Dot active={active} />}  // optional
  />
  <Carousel.Prev className="…" />
  <Carousel.Next className="…" />
</Carousel>
```

- Slide sizing is consumer CSS (`w-full` → one per page, `w-1/2` → two per
  page). Multiple-slides-per-page therefore costs the library nothing.
- `Carousel.Prev` / `Carousel.Next` advance by one slide; snapping settles the
  final position. Disabled state at the ends (no loop).
- All subcomponents must be descendants of `<Carousel>`; using them outside is
  a dev-time error (throw from context hook).

## Core mechanics — three-tier progressive enhancement

1. **Physics (all browsers).** Track: `overflow: auto` on the main axis,
   `scroll-snap-type: x|y mandatory`, `overscroll-behavior: contain` on the
   main axis, hidden scrollbar. Slides: `scroll-snap-align` per the `align`
   prop. Inline styles, applied to the track/slides directly.
2. **Active-slide state.** Feature-detect scroll-snap events
   (`'onscrollsnapchange' in window`):
   - *Supported (Chrome/Edge 129+, Safari 18.2+):* `scrollsnapchanging`
     updates the active index mid-gesture from the browser's actual chosen
     snap target (`snapTargetInline` / `snapTargetBlock` per orientation);
     `scrollsnapchange` confirms on settle.
   - *Fallback (Firefox, older Safari):* rAF-throttled `scroll` listener +
     nearest-slide math from slide offsets — a pure, unit-testable
     `getActiveFromScroll(scrollPos, slideOffsets)` function. `scrollend`
     (or a debounce where unavailable) confirms settle.
3. **Navigation.** `scrollTo({ left|top, behavior: 'smooth' })`; downgraded to
   instant when `prefers-reduced-motion: reduce`.

Docs include a pure-CSS `::scroll-marker` / `::scroll-button()` recipe
(Chrome 135+, Safari 18.2+) for consumers who want zero-JS dots and don't need
custom marker content.

## Orientation

`orientation="vertical"` flips the axis everywhere: `scroll-snap-type: y
mandatory`, `overflow-y`, `overscroll-behavior-y: contain`, `snapTargetBlock`,
`scrollTo({ top })`, and Up/Down arrow keys on markers. Documented caveat: a
vertical carousel must live in a height-constrained container.

## Accessibility

WAI-ARIA carousel pattern (grouped-slides variant, no autoplay concerns):

- Root: `role="group"`, `aria-roledescription="carousel"`, consumer-supplied
  `aria-label`.
- Slides: `aria-roledescription="slide"`, `aria-label` "n of N".
- Markers: `role="tablist"` / `role="tab"`, `aria-selected`, roving tabindex,
  arrow-key navigation (axis-aware), `aria-controls` → slide ids.
- Prev/Next: real `<button>`s with default `aria-label`s ("Previous slide" /
  "Next slide"), overridable; `disabled` at the ends.
- Track is keyboard-scrollable natively (it's a scroll container); no
  additional key handling on the track itself.

## Error handling & edge cases

- Zero or one slide: renders, markers/buttons no-op (buttons disabled).
- Slides added/removed at runtime: re-measure via `ResizeObserver` on the
  track + children count from context registration.
- SSR-safe: no window access at module scope; initial active index =
  `defaultSlide` (or `slide`).
- `disabled` state is not needed in v1 (unlike reveal-row) — out of scope.

## Testing

- Pure math (`getActiveFromScroll`, offset helpers): exhaustive unit tests.
- Components: vitest + jsdom — snap-event handling via synthetic
  `scrollsnapchanging`/`scrollsnapchange` events, fallback path via synthetic
  scroll events, controlled/uncontrolled state, a11y roles/attributes,
  keyboard navigation on markers.
- Playground page for real-device gesture feel (both orientations), as in
  reveal-row.

## Open questions

None — scope, naming, markers strategy, orientation, and architecture
(pure React) were all resolved during design review.

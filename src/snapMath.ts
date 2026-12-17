import {
  CAROUSEL_ALIGN,
  CAROUSEL_ORIENTATION,
  type CarouselAlign,
  type CarouselOrientation,
} from './types'

/**
 * Index of the snap position nearest to `scrollPos`. Positions must be in
 * ascending order (they are: slides are measured in DOM order).
 */
export function getActiveFromScroll(
  scrollPos: number,
  snapPositions: number[],
): number {
  let best = 0
  let bestDist = Number.POSITIVE_INFINITY
  for (let i = 0; i < snapPositions.length; i++) {
    const position = snapPositions[i]
    if (position === undefined) continue
    const dist = Math.abs(position - scrollPos)
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  }
  return best
}

/** RTL tracks scroll from 0 down to negative values. */
export function isRtl(el: HTMLElement): boolean {
  return getComputedStyle(el).direction === 'rtl'
}

/** How far the track is scrolled from its first slide, in either reading direction. */
export function getScrollOffset(track: HTMLElement, horizontal: boolean) {
  if (!horizontal) return track.scrollTop
  // Safari also reports the stretch past the first slide, as the opposite sign.
  return Math.max(0, isRtl(track) ? -track.scrollLeft : track.scrollLeft)
}

/**
 * Distance from the first slide to each slide, clamped to the scrollable range.
 * Assumes `track` is the slides' offsetParent (track is position: relative).
 */
export function getSnapPositions(
  track: HTMLElement,
  slides: HTMLElement[],
  align: CarouselAlign,
  orientation: CarouselOrientation,
  rtl = false,
): number[] {
  const horizontal = orientation === CAROUSEL_ORIENTATION.horizontal
  const viewport = horizontal ? track.clientWidth : track.clientHeight
  const content = horizontal ? track.scrollWidth : track.scrollHeight
  const maxScroll = Math.max(0, content - viewport)
  return slides.map((slide) => {
    const size = horizontal ? slide.offsetWidth : slide.offsetHeight
    const offset = !horizontal
      ? slide.offsetTop
      : rtl
        ? viewport - slide.offsetLeft - size
        : slide.offsetLeft
    const raw =
      align === CAROUSEL_ALIGN.center ? offset - (viewport - size) / 2 : offset
    return Math.min(Math.max(raw, 0), maxScroll)
  })
}

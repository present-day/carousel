import type { CSSProperties, ReactNode } from 'react'

export const CAROUSEL_ORIENTATION = {
  horizontal: 'horizontal',
  vertical: 'vertical',
} as const

export type CarouselOrientation =
  (typeof CAROUSEL_ORIENTATION)[keyof typeof CAROUSEL_ORIENTATION]

export const CAROUSEL_ALIGN = {
  start: 'start',
  center: 'center',
} as const

export type CarouselAlign = (typeof CAROUSEL_ALIGN)[keyof typeof CAROUSEL_ALIGN]

export type CarouselClassNames = {
  root?: string
  track?: string
  slide?: string
}

export type CarouselMarkersClassNames = {
  list?: string
  marker?: string
  markerActive?: string
}

export type CarouselProps = {
  /** `Carousel.Slide` children plus any controls (`Carousel.Markers`, etc.). */
  children: ReactNode
  /** Initial slide when uncontrolled. @default 0 */
  defaultSlide?: number
  /** Controlled active slide index. */
  slide?: number
  /** Fires when the settled slide changes (after snap completes). */
  onSlideChange?: (index: number) => void
  /** Scroll axis. @default 'horizontal' */
  orientation?: CarouselOrientation
  /** scroll-snap-align of slides. @default 'start' */
  align?: CarouselAlign
  classNames?: CarouselClassNames
  /** Accessible name for the carousel region. */
  'aria-label'?: string
  className?: string
  style?: CSSProperties
}

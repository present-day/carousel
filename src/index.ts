import { Next, Prev } from './Buttons'
import { Carousel as CarouselRoot } from './Carousel'
import { Markers } from './Markers'
import { Slide } from './Slide'

export const Carousel = Object.assign(CarouselRoot, {
  Slide,
  Markers,
  Prev,
  Next,
})

export type { CarouselButtonProps } from './Buttons'
export type { CarouselMarkersProps } from './Markers'
export type { CarouselSlideProps } from './Slide'
export * from './types'

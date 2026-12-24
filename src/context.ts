import { createContext, useContext } from 'react'
import type { CarouselAlign, CarouselOrientation } from './types'

export type CarouselContextValue = {
  activeIndex: number
  /** Where a glide under way is going; `activeIndex` at rest. */
  headingIndex: number
  slideCount: number
  orientation: CarouselOrientation
  align: CarouselAlign
  getSlideId: (index: number) => string
  registerSlide: (index: number, el: HTMLElement | null) => void
  scrollToIndex: (index: number) => void
  /** Moves from where the carousel is heading, not from where it is. */
  scrollBySlides: (step: 1 | -1) => void
  focusTrack: () => void
  slideClassName?: string
}

export const CarouselContext = createContext<CarouselContextValue | null>(null)

export function useCarouselContext(component: string): CarouselContextValue {
  const context = useContext(CarouselContext)
  if (!context) {
    throw new Error(`<${component}> must be used within <Carousel>`)
  }
  return context
}

/** Index of the current slide, provided per-slide by the Carousel root. */
export const SlideIndexContext = createContext<number>(-1)

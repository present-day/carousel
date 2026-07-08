import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useContext,
} from 'react'
import { SlideIndexContext, useCarouselContext } from './context'
import { join } from './join'

export type CarouselSlideProps = {
  children: ReactNode
  className?: string
  style?: CSSProperties
}

export function Slide({ children, className, style }: CarouselSlideProps) {
  const context = useCarouselContext('Carousel.Slide')
  const index = useContext(SlideIndexContext)
  const { registerSlide } = context

  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      registerSlide(index, el)
    },
    [registerSlide, index],
  )

  return (
    // biome-ignore lint/a11y/useSemanticElements: explicit role required by ARIA slide pattern
    <div
      ref={ref}
      id={context.getSlideId(index)}
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${context.slideCount}`}
      className={join(context.slideClassName, className)}
      style={{ scrollSnapAlign: context.align, flexShrink: 0, ...style }}
    >
      {children}
    </div>
  )
}

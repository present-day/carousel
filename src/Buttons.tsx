import type { CSSProperties, ReactNode } from 'react'
import { useCarouselContext } from './context'

export type CarouselButtonProps = {
  className?: string
  style?: CSSProperties
  children?: ReactNode
  'aria-label'?: string
}

export function Prev({
  className,
  style,
  children,
  'aria-label': ariaLabel = 'Previous slide',
}: CarouselButtonProps) {
  const { activeIndex, scrollToIndex } = useCarouselContext('Carousel.Prev')
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={activeIndex <= 0}
      onClick={() => scrollToIndex(activeIndex - 1)}
      className={className}
      style={style}
    >
      {children}
    </button>
  )
}

export function Next({
  className,
  style,
  children,
  'aria-label': ariaLabel = 'Next slide',
}: CarouselButtonProps) {
  const { activeIndex, slideCount, scrollToIndex } =
    useCarouselContext('Carousel.Next')
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={activeIndex >= slideCount - 1}
      onClick={() => scrollToIndex(activeIndex + 1)}
      className={className}
      style={style}
    >
      {children}
    </button>
  )
}

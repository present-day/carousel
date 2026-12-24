import { type CSSProperties, type ReactNode, useRef } from 'react'
import { useCarouselContext } from './context'
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect'

export type CarouselButtonProps = {
  className?: string
  style?: CSSProperties
  children?: ReactNode
  'aria-label'?: string
}

function StepButton({
  step,
  disabled,
  component,
  ...props
}: CarouselButtonProps & {
  step: 1 | -1
  disabled: boolean
  component: string
}) {
  const { scrollBySlides, focusTrack } = useCarouselContext(component)
  const focusedRef = useRef(false)

  // A button that disables itself drops keyboard focus back to the page. Runs
  // before Firefox gets to blur it.
  useIsomorphicLayoutEffect(() => {
    if (!disabled || !focusedRef.current) return
    focusedRef.current = false
    focusTrack()
  }, [disabled, focusTrack])

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => scrollBySlides(step)}
      onFocus={() => {
        focusedRef.current = true
      }}
      onBlur={() => {
        focusedRef.current = false
      }}
      {...props}
    />
  )
}

export function Prev({
  'aria-label': ariaLabel = 'Previous slide',
  ...props
}: CarouselButtonProps) {
  const { activeIndex, headingIndex } = useCarouselContext('Carousel.Prev')
  return (
    <StepButton
      {...props}
      aria-label={ariaLabel}
      component="Carousel.Prev"
      step={-1}
      disabled={Math.max(activeIndex, headingIndex) <= 0}
    />
  )
}

export function Next({
  'aria-label': ariaLabel = 'Next slide',
  ...props
}: CarouselButtonProps) {
  const { activeIndex, headingIndex, slideCount } =
    useCarouselContext('Carousel.Next')
  return (
    <StepButton
      {...props}
      aria-label={ariaLabel}
      component="Carousel.Next"
      step={1}
      disabled={Math.min(activeIndex, headingIndex) >= slideCount - 1}
    />
  )
}

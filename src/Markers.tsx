import { type KeyboardEvent, type ReactNode, useRef } from 'react'
import { useCarouselContext } from './context'
import { join } from './join'
import { isRtl } from './snapMath'
import { CAROUSEL_ORIENTATION, type CarouselMarkersClassNames } from './types'

export type CarouselMarkersProps = {
  classNames?: CarouselMarkersClassNames
  renderMarker?: (index: number, active: boolean) => ReactNode
  /** Accessible name for the marker list. @default 'Slides' */
  'aria-label'?: string
}

export function Markers({
  classNames,
  renderMarker,
  'aria-label': ariaLabel = 'Slides',
}: CarouselMarkersProps) {
  const { activeIndex, slideCount, orientation, getSlideId, scrollToIndex } =
    useCarouselContext('Carousel.Markers')
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  // Trim stale refs when slideCount shrinks, including down to <= 1 (the
  // early return below stops rendering buttons entirely).
  tabRefs.current.length = slideCount

  if (slideCount <= 1) return null

  const horizontal = orientation === CAROUSEL_ORIENTATION.horizontal

  const select = (index: number) => {
    scrollToIndex(index)
    tabRefs.current[index]?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = isRtl(event.currentTarget)
    const prevKey = !horizontal ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
    const nextKey = !horizontal ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
    let target = -1
    if (event.key === prevKey) target = Math.max(0, activeIndex - 1)
    else if (event.key === nextKey)
      target = Math.min(slideCount - 1, activeIndex + 1)
    else if (event.key === 'Home') target = 0
    else if (event.key === 'End') target = slideCount - 1
    if (target < 0 || target === activeIndex) return
    event.preventDefault()
    select(target)
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      aria-orientation={orientation}
      className={classNames?.list}
      onKeyDown={onKeyDown}
    >
      {Array.from({ length: slideCount }, (_, index) => {
        const active = index === activeIndex
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: markers are positional by nature
            key={index}
            ref={(el) => {
              tabRefs.current[index] = el
            }}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={getSlideId(index)}
            aria-label={`Go to slide ${index + 1}`}
            tabIndex={active ? 0 : -1}
            className={join(
              classNames?.marker,
              active ? classNames?.markerActive : undefined,
            )}
            onClick={() => scrollToIndex(index)}
          >
            {renderMarker?.(index, active)}
          </button>
        )
      })}
    </div>
  )
}

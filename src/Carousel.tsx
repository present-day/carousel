import {
  Children,
  type CSSProperties,
  isValidElement,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  CarouselContext,
  type CarouselContextValue,
  SlideIndexContext,
} from './context'
import { join } from './join'
import { Slide } from './Slide'
import {
  CAROUSEL_ALIGN,
  CAROUSEL_ORIENTATION,
  type CarouselProps,
} from './types'

export function Carousel({
  children,
  defaultSlide = 0,
  slide,
  orientation = CAROUSEL_ORIENTATION.horizontal,
  align = CAROUSEL_ALIGN.start,
  classNames,
  className,
  style,
  'aria-label': ariaLabel,
}: CarouselProps) {
  const horizontal = orientation === CAROUSEL_ORIENTATION.horizontal

  const items = Children.toArray(children)
  const slideItems = items.filter(
    (item) => isValidElement(item) && item.type === Slide,
  )
  const otherItems = items.filter(
    (item) => !(isValidElement(item) && item.type === Slide),
  )
  const slideCount = slideItems.length

  const trackRef = useRef<HTMLDivElement | null>(null)
  const slideElsRef = useRef<Array<HTMLElement | null>>([])
  // Task 5 adds the setter: const [internalActive, setInternalActive] = useState(defaultSlide)
  const [internalActive] = useState(defaultSlide)
  const isControlled = slide !== undefined
  const activeIndex = isControlled ? slide : internalActive

  const baseId = useId()
  const getSlideId = useCallback(
    (index: number) => `${baseId}-slide-${index}`,
    [baseId],
  )
  const registerSlide = useCallback((index: number, el: HTMLElement | null) => {
    slideElsRef.current[index] = el
  }, [])

  // Replaced with a real implementation in the navigation task.
  const scrollToIndex = useCallback((_index: number) => {}, [])

  const trackStyle: CSSProperties = {
    position: 'relative',
    display: 'flex',
    flexDirection: horizontal ? 'row' : 'column',
    overflowX: horizontal ? 'auto' : 'hidden',
    overflowY: horizontal ? 'hidden' : 'auto',
    scrollSnapType: horizontal ? 'x mandatory' : 'y mandatory',
    overscrollBehaviorX: horizontal ? 'contain' : undefined,
    overscrollBehaviorY: horizontal ? undefined : 'contain',
    scrollbarWidth: 'none',
    WebkitOverflowScrolling: 'touch',
  }

  const contextValue = useMemo<CarouselContextValue>(
    () => ({
      activeIndex,
      slideCount,
      orientation,
      align,
      getSlideId,
      registerSlide,
      scrollToIndex,
      slideClassName: classNames?.slide,
    }),
    [
      activeIndex,
      slideCount,
      orientation,
      align,
      getSlideId,
      registerSlide,
      scrollToIndex,
      classNames?.slide,
    ],
  )

  return (
    <CarouselContext.Provider value={contextValue}>
      {/* biome-ignore lint/a11y/useSemanticElements: explicit role required by ARIA carousel pattern */}
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={ariaLabel}
        data-active-slide={activeIndex}
        className={join(classNames?.root, className)}
        style={style}
      >
        <div
          ref={trackRef}
          data-orientation={orientation}
          className={classNames?.track}
          style={trackStyle}
        >
          {slideItems.map((item, index) => (
            <SlideIndexContext.Provider
              key={isValidElement(item) && item.key != null ? item.key : index}
              value={index}
            >
              {item}
            </SlideIndexContext.Provider>
          ))}
        </div>
        {otherItems}
      </div>
    </CarouselContext.Provider>
  )
}

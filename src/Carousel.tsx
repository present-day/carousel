import {
  Children,
  type CSSProperties,
  isValidElement,
  useCallback,
  useEffect,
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
import { getActiveFromScroll, getSnapPositions } from './snapMath'
import {
  prefersReducedMotion,
  supportsScrollEnd,
  supportsSnapEvents,
} from './support'
import {
  CAROUSEL_ALIGN,
  CAROUSEL_ORIENTATION,
  type CarouselProps,
} from './types'
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect'

const SETTLE_DEBOUNCE_MS = 150

export function Carousel({
  children,
  defaultSlide = 0,
  slide,
  onSlideChange,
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
  const slideKeys = slideItems
    .map((item) => (isValidElement(item) ? item.key : ''))
    .join()

  const trackRef = useRef<HTMLDivElement | null>(null)
  const slideElsRef = useRef<Array<HTMLElement | null>>([])
  const [internalActive, setInternalActive] = useState(defaultSlide)
  const isControlled = slide !== undefined
  const rawActiveIndex = isControlled ? slide : internalActive
  // Clamp so an out-of-bounds defaultSlide/slide (e.g. stale after slides
  // shrink) can't leak into the data attribute, Markers, or Prev/Next.
  const activeIndex =
    slideCount > 0
      ? Math.min(Math.max(rawActiveIndex, 0), slideCount - 1)
      : rawActiveIndex

  const baseId = useId()
  const getSlideId = useCallback(
    (index: number) => `${baseId}-slide-${index}`,
    [baseId],
  )
  const registerSlide = useCallback((index: number, el: HTMLElement | null) => {
    slideElsRef.current[index] = el
  }, [])

  const lastSettledRef = useRef(isControlled ? slide : defaultSlide)

  const setActive = useCallback(
    (index: number, settled: boolean) => {
      if (!isControlled) setInternalActive(index)
      if (settled && index !== lastSettledRef.current) {
        lastSettledRef.current = index
        onSlideChange?.(index)
      }
    },
    [isControlled, onSlideChange],
  )

  const measure = useCallback((): number[] => {
    const track = trackRef.current
    if (!track) return []
    const slides = slideElsRef.current.filter(
      (el): el is HTMLElement => el !== null,
    )
    return getSnapPositions(track, slides, align, orientation)
  }, [align, orientation])

  const scrollToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current
      if (!track || slideCount === 0) return
      const clamped = Math.min(Math.max(index, 0), slideCount - 1)
      const target = measure()[clamped]
      if (target === undefined) return
      const behavior: ScrollBehavior = prefersReducedMotion()
        ? 'auto'
        : 'smooth'
      track.scrollTo(
        horizontal ? { left: target, behavior } : { top: target, behavior },
      )
    },
    [horizontal, measure, slideCount],
  )

  // Mount-only: instantly position the track at the initial active slide
  // (nonzero defaultSlide, or an initial controlled `slide`). Runs as a
  // layout effect so it lands before paint and before the ResizeObserver
  // below attaches — otherwise consumers see a flash of slide 0, or the
  // observer's own initial delivery (see below) can clobber it first.
  useIsomorphicLayoutEffect(() => {
    const track = trackRef.current
    if (!track || activeIndex <= 0) return
    const target = measure()[activeIndex]
    if (target === undefined) return
    if (horizontal) track.scrollLeft = target
    else track.scrollTop = target
    // Mount-only by design: re-positioning after this belongs to
    // scrollToIndex (controlled-prop effect, Markers, Prev/Next), not here.
  }, [])

  // Controlled mode: follow the slide prop.
  useEffect(() => {
    if (isControlled && slide !== lastSettledRef.current) {
      scrollToIndex(slide)
    }
  }, [isControlled, slide, scrollToIndex])

  // Fallback active-state tracking for browsers without scroll-snap events
  // (Firefox, Safari < 18.2): rAF-throttled scroll + scrollend/debounce settle.
  useEffect(() => {
    const track = trackRef.current
    if (!track || supportsSnapEvents()) return

    let frame = 0
    let settleTimer: ReturnType<typeof setTimeout> | undefined
    const readActive = () =>
      getActiveFromScroll(
        horizontal ? track.scrollLeft : track.scrollTop,
        measure(),
      )

    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0
          setActive(readActive(), false)
        })
      }
      if (!supportsScrollEnd()) {
        if (settleTimer) clearTimeout(settleTimer)
        settleTimer = setTimeout(
          () => setActive(readActive(), true),
          SETTLE_DEBOUNCE_MS,
        )
      }
    }
    const onScrollEnd = () => setActive(readActive(), true)

    track.addEventListener('scroll', onScroll, { passive: true })
    if (supportsScrollEnd()) track.addEventListener('scrollend', onScrollEnd)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      if (settleTimer) clearTimeout(settleTimer)
      track.removeEventListener('scroll', onScroll)
      track.removeEventListener('scrollend', onScrollEnd)
    }
  }, [horizontal, measure, setActive])

  // Native path: the browser reports its chosen snap target directly.
  // scrollsnapchanging fires mid-gesture (eager UI update); scrollsnapchange
  // fires once the scroll settles on a new target.
  useEffect(() => {
    const track = trackRef.current
    if (!track || !supportsSnapEvents()) return

    type SnapEvent = Event & {
      snapTargetInline: Element | null
      snapTargetBlock: Element | null
    }
    const indexOfTarget = (event: Event): number => {
      const snapEvent = event as SnapEvent
      const target = horizontal
        ? snapEvent.snapTargetInline
        : snapEvent.snapTargetBlock
      if (!target) return -1
      return slideElsRef.current.indexOf(target as HTMLElement)
    }
    const onChanging = (event: Event) => {
      const index = indexOfTarget(event)
      if (index >= 0) setActive(index, false)
    }
    // Once the scroll has settled, the browser's target sits at the current
    // position (snap positions are clamped, so end slides that share one
    // still match). Chrome also fires a late scrollsnapchange naming slide 0
    // after the mount effect jumps to a nonzero slide; that stale target is
    // elsewhere, so settle on the slide actually under the track instead.
    const onChange = (event: Event) => {
      const index = indexOfTarget(event)
      if (index < 0) return
      const track = trackRef.current
      const positions = measure()
      const target = positions[index]
      if (!track || target === undefined) return setActive(index, true)
      const position = horizontal ? track.scrollLeft : track.scrollTop
      setActive(
        Math.abs(target - position) <= 1
          ? index
          : getActiveFromScroll(position, positions),
        true,
      )
    }

    track.addEventListener('scrollsnapchanging', onChanging)
    track.addEventListener('scrollsnapchange', onChange)
    return () => {
      track.removeEventListener('scrollsnapchanging', onChanging)
      track.removeEventListener('scrollsnapchange', onChange)
    }
  }, [horizontal, measure, setActive])

  // Not every browser makes scrolling elements keyboard-focusable on its own.
  // Slides are observed too, since they can grow without resizing the track.
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const update = () => {
      const overflows = horizontal
        ? track.scrollWidth - track.clientWidth > 1
        : track.scrollHeight - track.clientHeight > 1
      if (overflows) track.tabIndex = 0
      else track.removeAttribute('tabindex')
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(track)
    for (const slide of track.children) {
      observer.observe(slide, { box: 'border-box' })
    }
    return () => observer.disconnect()
  }, [horizontal, slideKeys])

  // Layout changes (container resize, slide size changes) can silently move
  // the snapped slide; re-derive active from the current scroll position.
  // Real browsers deliver an initial callback right after `observe()` is
  // called, reporting the already-known size — that delivery carries no new
  // information and must not clobber the position the mount effect above
  // just set. `firstDeliveryRef` swallows exactly that one delivery per
  // `observe()` call; every delivery after it re-derives as normal.
  const firstDeliveryRef = useRef(true)
  useEffect(() => {
    const track = trackRef.current
    if (!track || typeof ResizeObserver === 'undefined') return
    firstDeliveryRef.current = true
    const observer = new ResizeObserver(() => {
      if (firstDeliveryRef.current) {
        firstDeliveryRef.current = false
        return
      }
      const position = horizontal ? track.scrollLeft : track.scrollTop
      setActive(getActiveFromScroll(position, measure()), false)
    })
    observer.observe(track)
    return () => observer.disconnect()
  }, [horizontal, measure, setActive])

  // Keep the registry aligned when slides are removed.
  useEffect(() => {
    slideElsRef.current.length = slideCount
  }, [slideCount])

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

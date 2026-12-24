import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Next } from './Buttons'
import { Carousel } from './Carousel'
import { Slide } from './Slide'

/** Give track/slides real-looking layout metrics (jsdom reports all zeros). */
function mockLayout(root: HTMLElement, slideWidth = 300) {
  const track = root.querySelector('[data-orientation]') as HTMLElement
  Object.defineProperties(track, {
    clientWidth: { value: slideWidth, configurable: true },
    scrollWidth: {
      value: slideWidth * track.children.length,
      configurable: true,
    },
  })
  Array.from(track.children).forEach((slide, i) => {
    Object.defineProperties(slide, {
      offsetLeft: { value: slideWidth * i, configurable: true },
      offsetWidth: { value: slideWidth, configurable: true },
    })
  })
  return track
}

/**
 * Like `mockLayout`, but patches measurements on `HTMLElement.prototype`
 * *before* mount, rather than on specific instances after it. The mount-time
 * positioning layout effect runs synchronously inside `render()` — before
 * `mockLayout` could reach in and stamp real instances with fake numbers —
 * so tests asserting on that effect need the fake-but-honest numbers to
 * already be live the moment the track and slides are created.
 * Call the returned function to restore the original descriptors.
 */
function mockLayoutPrototype(slideWidth = 300) {
  const proto = HTMLElement.prototype
  const props = [
    'clientWidth',
    'scrollWidth',
    'offsetLeft',
    'offsetWidth',
  ] as const
  const originals = props.map(
    (prop) => [prop, Object.getOwnPropertyDescriptor(proto, prop)] as const,
  )

  const isTrack = (el: HTMLElement) => el.hasAttribute('data-orientation')
  const isSlide = (el: HTMLElement) =>
    el.getAttribute('role') === 'group' &&
    el.getAttribute('aria-roledescription') === 'slide'
  const siblingIndex = (el: HTMLElement) =>
    Array.from(el.parentElement?.children ?? []).indexOf(el)

  Object.defineProperties(proto, {
    clientWidth: {
      configurable: true,
      get(this: HTMLElement) {
        return isTrack(this) ? slideWidth : 0
      },
    },
    scrollWidth: {
      configurable: true,
      get(this: HTMLElement) {
        return isTrack(this) ? slideWidth * this.children.length : 0
      },
    },
    offsetLeft: {
      configurable: true,
      get(this: HTMLElement) {
        return isSlide(this) ? siblingIndex(this) * slideWidth : 0
      },
    },
    offsetWidth: {
      configurable: true,
      get(this: HTMLElement) {
        return isSlide(this) ? slideWidth : 0
      },
    },
  })

  return () => {
    for (const [prop, descriptor] of originals) {
      if (descriptor) Object.defineProperty(proto, prop, descriptor)
      else delete (proto as unknown as Record<string, unknown>)[prop]
    }
  }
}

describe('Carousel structure', () => {
  it('renders root ARIA and horizontal physics styles on the track', () => {
    render(
      <Carousel aria-label="Demo" classNames={{ root: 'r', track: 't' }}>
        <Slide>one</Slide>
        <Slide>two</Slide>
      </Carousel>,
    )
    const root = screen.getByRole('group', { name: 'Demo' })
    expect(root).toHaveAttribute('aria-roledescription', 'carousel')
    expect(root).toHaveAttribute('data-active-slide', '0')
    expect(root).toHaveClass('r')

    const track = root.querySelector('[data-orientation="horizontal"]')
    expect(track).toHaveClass('t')
    expect(track).toHaveStyle({
      position: 'relative',
      display: 'flex',
      overflowX: 'auto',
      scrollSnapType: 'x mandatory',
    })
  })

  it('flips physics styles for vertical orientation', () => {
    render(
      <Carousel aria-label="Demo" orientation="vertical">
        <Slide>one</Slide>
      </Carousel>,
    )
    const track = screen
      .getByRole('group', { name: 'Demo' })
      .querySelector('[data-orientation="vertical"]')
    expect(track).toHaveStyle({
      flexDirection: 'column',
      overflowY: 'auto',
      scrollSnapType: 'y mandatory',
    })
  })

  it('renders non-slide children outside the scroll track', () => {
    render(
      <Carousel aria-label="Demo">
        <Slide>one</Slide>
        <button type="button">after</button>
      </Carousel>,
    )
    const root = screen.getByRole('group', { name: 'Demo' })
    const track = root.querySelector('[data-orientation]')
    const button = screen.getByRole('button', { name: 'after' })
    expect(track).not.toContainElement(button)
    expect(root).toContainElement(button)
  })

  it('respects center align on slides', () => {
    render(
      <Carousel aria-label="Demo" align="center">
        <Slide>one</Slide>
      </Carousel>,
    )
    expect(screen.getByRole('group', { name: '1 of 1' })).toHaveStyle({
      scrollSnapAlign: 'center',
    })
  })
})

describe('active slide state (fallback path)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  // jsdom 29 ships `onscrollend`, so supportsScrollEnd() is true here and the
  // fallback effect settles via the `scrollend` listener rather than arming
  // the 150ms debounce timer. We flush timers for the rAF-throttled eager
  // update, then dispatch `scrollend` ourselves to trigger the settled update.
  it('updates active slide from scroll position and settles via scrollend', () => {
    const onSlideChange = vi.fn()
    render(
      <Carousel aria-label="Demo" onSlideChange={onSlideChange}>
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Slide>three</Slide>
      </Carousel>,
    )
    const root = screen.getByRole('group', { name: 'Demo' })
    const track = mockLayout(root)

    track.scrollLeft = 300
    fireEvent.scroll(track)
    act(() => {
      vi.runAllTimers() // flush mocked rAF for the eager update
    })
    fireEvent(track, new Event('scrollend'))

    expect(root).toHaveAttribute('data-active-slide', '1')
    expect(onSlideChange).toHaveBeenCalledTimes(1)
    expect(onSlideChange).toHaveBeenCalledWith(1)
  })

  it('does not fire onSlideChange when settling on the same slide', () => {
    const onSlideChange = vi.fn()
    render(
      <Carousel aria-label="Demo" onSlideChange={onSlideChange}>
        <Slide>one</Slide>
        <Slide>two</Slide>
      </Carousel>,
    )
    const track = mockLayout(screen.getByRole('group', { name: 'Demo' }))

    track.scrollLeft = 20 // wobble that settles back on slide 0
    fireEvent.scroll(track)
    act(() => {
      vi.runAllTimers()
    })
    fireEvent(track, new Event('scrollend'))

    expect(onSlideChange).not.toHaveBeenCalled()
  })

  it('starts at defaultSlide', () => {
    render(
      <Carousel aria-label="Demo" defaultSlide={2}>
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Slide>three</Slide>
      </Carousel>,
    )
    expect(screen.getByRole('group', { name: 'Demo' })).toHaveAttribute(
      'data-active-slide',
      '2',
    )
  })
})

describe('controlled mode', () => {
  it('derives active slide from the slide prop', () => {
    render(
      <Carousel aria-label="Demo" slide={1} onSlideChange={() => {}}>
        <Slide>one</Slide>
        <Slide>two</Slide>
      </Carousel>,
    )
    expect(screen.getByRole('group', { name: 'Demo' })).toHaveAttribute(
      'data-active-slide',
      '1',
    )
  })

  it('scrolls the track when the slide prop changes', () => {
    const { rerender } = render(
      <Carousel aria-label="Demo" slide={0} onSlideChange={() => {}}>
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Slide>three</Slide>
      </Carousel>,
    )
    const track = mockLayout(screen.getByRole('group', { name: 'Demo' }))
    const scrollTo = vi.spyOn(track, 'scrollTo')

    rerender(
      <Carousel aria-label="Demo" slide={2} onSlideChange={() => {}}>
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Slide>three</Slide>
      </Carousel>,
    )

    expect(scrollTo).toHaveBeenCalledWith({ left: 600, behavior: 'smooth' })
  })

  it('goes back when the slide prop is set back before the glide ends', () => {
    const tree = (slide: number) => (
      <Carousel aria-label="Demo" slide={slide} onSlideChange={() => {}}>
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Slide>three</Slide>
      </Carousel>
    )
    const { rerender } = render(tree(0))
    const track = mockLayout(screen.getByRole('group', { name: 'Demo' }))
    const scrollTo = vi.spyOn(track, 'scrollTo')
    rerender(tree(2))
    rerender(tree(0))
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 0, behavior: 'smooth' })
  })

  it('goes back once the scroll position catches up with the glide', () => {
    vi.useFakeTimers()
    const tree = (slide: number) => (
      <Carousel aria-label="Demo" slide={slide} onSlideChange={() => {}}>
        <Slide>one</Slide>
        <Slide>two</Slide>
      </Carousel>
    )
    const { rerender } = render(tree(0))
    const track = mockLayout(screen.getByRole('group', { name: 'Demo' }))
    const scrollTo = vi.spyOn(track, 'scrollTo').mockImplementation(() => {})
    rerender(tree(1))
    rerender(tree(0))
    scrollTo.mockClear()
    track.scrollLeft = 40
    vi.advanceTimersByTime(100)
    vi.useRealTimers()
    expect(scrollTo.mock.calls).toEqual([[{ left: 0, behavior: 'smooth' }]])
  })

  it('reports the slide it was on when the user goes back to it mid-glide', () => {
    const onSlideChange = vi.fn()
    const tree = (slide: number) => (
      <Carousel aria-label="Demo" slide={slide} onSlideChange={onSlideChange}>
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Slide>three</Slide>
      </Carousel>
    )
    const { rerender } = render(tree(0))
    const track = mockLayout(screen.getByRole('group', { name: 'Demo' }))
    vi.spyOn(track, 'scrollTo').mockImplementation(() => {})
    rerender(tree(2))
    track.scrollLeft = 0
    fireEvent(track, new Event('scrollend'))
    expect(onSlideChange.mock.calls).toEqual([[0]])
    fireEvent(track, new Event('scrollend'))
    expect(onSlideChange).toHaveBeenCalledTimes(1)
  })

  it('glides on along the new axis when orientation changes', () => {
    const tree = (slide: number, orientation: 'horizontal' | 'vertical') => (
      <Carousel aria-label="Demo" slide={slide} orientation={orientation}>
        <Slide>one</Slide>
        <Slide>two</Slide>
      </Carousel>
    )
    const { rerender } = render(tree(0, 'horizontal'))
    const track = mockLayout(screen.getByRole('group', { name: 'Demo' }))
    const scrollTo = vi.spyOn(track, 'scrollTo')
    rerender(tree(1, 'horizontal'))
    rerender(tree(1, 'vertical'))
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' })
  })

  it('leaves a glide the user started alone when slides are added', () => {
    const tree = (names: string[]) => (
      <Carousel aria-label="Demo" slide={0} onSlideChange={() => {}}>
        {names.map((name) => (
          <Slide key={name}>{name}</Slide>
        ))}
        <Next />
      </Carousel>
    )
    const { rerender } = render(tree(['one', 'two']))
    const track = mockLayout(screen.getByRole('group', { name: 'Demo' }))
    const scrollTo = vi.spyOn(track, 'scrollTo')
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }))
    rerender(tree(['one', 'two', 'three']))
    expect(scrollTo.mock.calls).toEqual([[{ left: 300, behavior: 'smooth' }]])
  })
})

describe('reduced motion', () => {
  it('uses instant scrolling when prefers-reduced-motion is set', () => {
    const original = window.matchMedia
    window.matchMedia = ((query: string) =>
      ({
        matches: query.includes('reduce'),
      }) as MediaQueryList) as typeof window.matchMedia

    const { rerender } = render(
      <Carousel aria-label="Demo" slide={0} onSlideChange={() => {}}>
        <Slide>one</Slide>
        <Slide>two</Slide>
      </Carousel>,
    )
    const track = mockLayout(screen.getByRole('group', { name: 'Demo' }))
    const scrollTo = vi.spyOn(track, 'scrollTo')

    rerender(
      <Carousel aria-label="Demo" slide={1} onSlideChange={() => {}}>
        <Slide>one</Slide>
        <Slide>two</Slide>
      </Carousel>,
    )

    expect(scrollTo).toHaveBeenCalledWith({ left: 300, behavior: 'auto' })
    window.matchMedia = original
  })
})

describe('native snap events path', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'onscrollsnapchange', {
      value: null,
      configurable: true,
    })
  })
  afterEach(() => {
    // @ts-expect-error cleanup of test-only property
    delete window.onscrollsnapchange
  })

  function dispatchSnapEvent(
    track: HTMLElement,
    type: string,
    target: Element,
  ) {
    const event = new Event(type, { bubbles: false })
    Object.defineProperty(event, 'snapTargetInline', { value: target })
    Object.defineProperty(event, 'snapTargetBlock', { value: target })
    act(() => {
      track.dispatchEvent(event)
    })
  }

  it('updates active slide eagerly on scrollsnapchanging without settling', () => {
    const onSlideChange = vi.fn()
    render(
      <Carousel aria-label="Demo" onSlideChange={onSlideChange}>
        <Slide>one</Slide>
        <Slide>two</Slide>
      </Carousel>,
    )
    const root = screen.getByRole('group', { name: 'Demo' })
    const track = root.querySelector('[data-orientation]') as HTMLElement
    const slideTwo = screen.getByRole('group', { name: '2 of 2' })

    dispatchSnapEvent(track, 'scrollsnapchanging', slideTwo)

    expect(root).toHaveAttribute('data-active-slide', '1')
    expect(onSlideChange).not.toHaveBeenCalled()
  })

  it('settles and fires onSlideChange on scrollsnapchange', () => {
    const onSlideChange = vi.fn()
    render(
      <Carousel aria-label="Demo" onSlideChange={onSlideChange}>
        <Slide>one</Slide>
        <Slide>two</Slide>
      </Carousel>,
    )
    const root = screen.getByRole('group', { name: 'Demo' })
    const track = root.querySelector('[data-orientation]') as HTMLElement
    const slideTwo = screen.getByRole('group', { name: '2 of 2' })

    dispatchSnapEvent(track, 'scrollsnapchange', slideTwo)

    expect(root).toHaveAttribute('data-active-slide', '1')
    expect(onSlideChange).toHaveBeenCalledWith(1)
  })

  it('ignores snap events whose target is not a registered slide', () => {
    render(
      <Carousel aria-label="Demo">
        <Slide>one</Slide>
      </Carousel>,
    )
    const root = screen.getByRole('group', { name: 'Demo' })
    const track = root.querySelector('[data-orientation]') as HTMLElement

    dispatchSnapEvent(track, 'scrollsnapchange', document.body)

    expect(root).toHaveAttribute('data-active-slide', '0')
  })

  // Chrome fires a late scrollsnapchange naming slide 0 after the mount effect
  // jumps the track to a nonzero starting slide.
  it('settles a glide that ends with no scrollend', () => {
    vi.useFakeTimers()
    try {
      const onSlideChange = vi.fn()
      const tree = (slide: number) => (
        <Carousel aria-label="Demo" slide={slide} onSlideChange={onSlideChange}>
          <Slide>one</Slide>
          <Slide>two</Slide>
          <Slide>three</Slide>
        </Carousel>
      )
      const { rerender } = render(tree(0))
      const track = mockLayout(screen.getByRole('group', { name: 'Demo' }))
      vi.spyOn(track, 'scrollTo').mockImplementation(() => {})
      rerender(tree(2))
      fireEvent(track, new Event('scrollend'))
      track.scrollLeft = 600
      fireEvent.scroll(track)
      act(() => vi.advanceTimersByTime(150))
      expect(onSlideChange.mock.calls).toEqual([[0], [2]])
    } finally {
      vi.useRealTimers()
    }
  })

  it('ignores a stale scrollsnapchange after starting on a controlled slide', () => {
    const onSlideChange = vi.fn()
    const restore = mockLayoutPrototype(300)
    try {
      render(
        <Carousel aria-label="Demo" slide={1} onSlideChange={onSlideChange}>
          <Slide>one</Slide>
          <Slide>two</Slide>
          <Slide>three</Slide>
        </Carousel>,
      )
      const root = screen.getByRole('group', { name: 'Demo' })
      const track = root.querySelector('[data-orientation]') as HTMLElement
      const slideOne = screen.getByRole('group', { name: '1 of 3' })

      dispatchSnapEvent(track, 'scrollsnapchange', slideOne)

      expect(track.scrollLeft).toBe(300)
      expect(onSlideChange).not.toHaveBeenCalled()
      expect(root).toHaveAttribute('data-active-slide', '1')
    } finally {
      restore()
    }
  })

  it('ignores a stale scrollsnapchange after starting on a nonzero defaultSlide', () => {
    const onSlideChange = vi.fn()
    const restore = mockLayoutPrototype(300)
    try {
      render(
        <Carousel
          aria-label="Demo"
          defaultSlide={2}
          onSlideChange={onSlideChange}
        >
          <Slide>one</Slide>
          <Slide>two</Slide>
          <Slide>three</Slide>
        </Carousel>,
      )
      const root = screen.getByRole('group', { name: 'Demo' })
      const track = root.querySelector('[data-orientation]') as HTMLElement
      const slideOne = screen.getByRole('group', { name: '1 of 3' })

      dispatchSnapEvent(track, 'scrollsnapchange', slideOne)

      expect(onSlideChange).not.toHaveBeenCalled()
      expect(root).toHaveAttribute('data-active-slide', '2')
    } finally {
      restore()
    }
  })

  it('trusts scrollsnapchange when its target matches the settled position', () => {
    const onSlideChange = vi.fn()
    const restore = mockLayoutPrototype(300)
    try {
      render(
        <Carousel aria-label="Demo" onSlideChange={onSlideChange}>
          <Slide>one</Slide>
          <Slide>two</Slide>
          <Slide>three</Slide>
        </Carousel>,
      )
      const root = screen.getByRole('group', { name: 'Demo' })
      const track = root.querySelector('[data-orientation]') as HTMLElement
      const slideThree = screen.getByRole('group', { name: '3 of 3' })

      track.scrollLeft = 600
      dispatchSnapEvent(track, 'scrollsnapchange', slideThree)

      expect(onSlideChange).toHaveBeenCalledWith(2)
      expect(root).toHaveAttribute('data-active-slide', '2')
    } finally {
      restore()
    }
  })
})

describe('initial mount positioning', () => {
  it('positions the track at a nonzero defaultSlide on mount and survives the ResizeObserver initial delivery', () => {
    const restore = mockLayoutPrototype(300)
    try {
      render(
        <Carousel aria-label="Demo" defaultSlide={2}>
          <Slide>one</Slide>
          <Slide>two</Slide>
          <Slide>three</Slide>
        </Carousel>,
      )
    } finally {
      restore()
    }

    const root = screen.getByRole('group', { name: 'Demo' })
    const track = root.querySelector('[data-orientation]') as HTMLElement
    // The ResizeObserver stub (test-setup.ts) already delivered its initial
    // callback synchronously during render/mount, above — asserting here
    // proves the mount effect's position wasn't clobbered by it.
    expect(track.scrollLeft).toBe(600)
    expect(root).toHaveAttribute('data-active-slide', '2')
  })

  it('positions the track for an initial controlled slide', () => {
    const restore = mockLayoutPrototype(300)
    try {
      render(
        <Carousel aria-label="Demo" slide={1} onSlideChange={() => {}}>
          <Slide>one</Slide>
          <Slide>two</Slide>
          <Slide>three</Slide>
        </Carousel>,
      )
    } finally {
      restore()
    }

    const root = screen.getByRole('group', { name: 'Demo' })
    const track = root.querySelector('[data-orientation]') as HTMLElement
    expect(track.scrollLeft).toBe(300)
    expect(root).toHaveAttribute('data-active-slide', '1')
  })
})

describe('keyboard access to the track', () => {
  const trackOf = () =>
    screen
      .getByRole('group', { name: 'Demo' })
      .querySelector('[data-orientation]')
  const carousel = (count: number) => (
    <Carousel aria-label="Demo">
      {Array.from({ length: count }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the slides never reorder
        <Slide key={i}>{i}</Slide>
      ))}
    </Carousel>
  )

  it('puts the track in the tab order only while it overflows', () => {
    const restore = mockLayoutPrototype()
    try {
      const { rerender } = render(carousel(3))
      expect(trackOf()).toHaveAttribute('tabindex', '0')
      rerender(carousel(1))
      expect(trackOf()).not.toHaveAttribute('tabindex')
      rerender(carousel(2))
      expect(trackOf()).toHaveAttribute('tabindex', '0')
    } finally {
      restore()
    }
  })
})

describe('slide size tracking', () => {
  it('follows replaced slides and padding changes when the count stays the same', () => {
    const observed = new Map<Element, ResizeObserverOptions | undefined>()
    class RecordingResizeObserver {
      #targets: Element[] = []
      observe(target: Element, options?: ResizeObserverOptions) {
        this.#targets.push(target)
        observed.set(target, options)
      }
      unobserve() {}
      disconnect() {
        for (const target of this.#targets) observed.delete(target)
      }
    }
    vi.stubGlobal('ResizeObserver', RecordingResizeObserver)
    try {
      const { rerender } = render(
        <Carousel aria-label="Demo">
          <Slide key="a">a</Slide>
        </Carousel>,
      )
      rerender(
        <Carousel aria-label="Demo">
          <Slide key="b">b</Slide>
        </Carousel>,
      )
      const slide = screen.getByText('b')
      expect(observed.get(slide)).toEqual({ box: 'border-box' })
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('activeIndex clamping', () => {
  it('clamps an out-of-bounds defaultSlide to the last slide', () => {
    render(
      <Carousel aria-label="Demo" defaultSlide={10}>
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Slide>three</Slide>
      </Carousel>,
    )
    expect(screen.getByRole('group', { name: 'Demo' })).toHaveAttribute(
      'data-active-slide',
      '2',
    )
  })
})

describe('edge cases', () => {
  it('renders an empty track with zero slides', () => {
    render(<Carousel aria-label="Demo">{null}</Carousel>)
    const root = screen.getByRole('group', { name: 'Demo' })
    expect(root.querySelector('[data-orientation]')).toBeEmptyDOMElement()
    expect(root).toHaveAttribute('data-active-slide', '0')
  })

  it('re-derives active slide when the track resizes, ignoring the observer initial delivery', () => {
    let trigger: (() => void) | undefined
    class TriggerableResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        trigger = () => callback([], this as unknown as ResizeObserver)
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    const original = globalThis.ResizeObserver
    globalThis.ResizeObserver =
      TriggerableResizeObserver as unknown as typeof ResizeObserver

    render(
      <Carousel aria-label="Demo">
        <Slide>one</Slide>
        <Slide>two</Slide>
      </Carousel>,
    )
    const root = screen.getByRole('group', { name: 'Demo' })
    const track = mockLayout(root)

    // First delivery mimics the real-browser callback fired right after
    // `observe()` — the Carousel must ignore it (it carries no new info).
    act(() => {
      trigger?.()
    })
    expect(root).toHaveAttribute('data-active-slide', '0')

    // A genuine, later resize: this one must be honored.
    track.scrollLeft = 300 // layout changed while no scroll event fired
    act(() => {
      trigger?.()
    })

    expect(root).toHaveAttribute('data-active-slide', '1')
    globalThis.ResizeObserver = original
  })
})

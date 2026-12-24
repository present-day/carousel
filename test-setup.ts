import { configure } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

// `bun run test:strict` runs every test as React's StrictMode would in development.
if (process.env.REACT_STRICT) configure({ reactStrictMode: true })

if (typeof globalThis.requestAnimationFrame === 'undefined') {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
    return setTimeout(() => cb(performance.now()), 0) as unknown as number
  }
}

if (typeof globalThis.cancelAnimationFrame === 'undefined') {
  globalThis.cancelAnimationFrame = (id: number) => {
    clearTimeout(id)
  }
}

// jsdom throws "Not implemented" for scrollTo. Apply the options so tests can
// assert resulting scrollLeft/scrollTop, and record calls for spying.
Element.prototype.scrollTo = function scrollTo(
  this: Element,
  options?: ScrollToOptions | number,
  y?: number,
) {
  if (typeof options === 'number') {
    this.scrollLeft = options
    this.scrollTop = y ?? this.scrollTop
    return
  }
  if (options?.left !== undefined) this.scrollLeft = options.left
  if (options?.top !== undefined) this.scrollTop = options.top
} as typeof Element.prototype.scrollTo

// Minimal ResizeObserver stub. Real browsers deliver an initial callback
// synchronously-ish right after `observe()` is called (reporting the
// already-known size); mimic that here so components that need to guard
// against it are exercised honestly. Tests that need to fire additional,
// later deliveries can still extend this via a custom global override.
class ResizeObserverStub {
  #callback: ResizeObserverCallback

  constructor(callback: ResizeObserverCallback) {
    this.#callback = callback
  }

  observe(target: Element) {
    this.#callback(
      [{ target } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    )
  }
  unobserve() {}
  disconnect() {}
}
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver =
    ResizeObserverStub as unknown as typeof ResizeObserver
}

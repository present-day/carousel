import '@testing-library/jest-dom'

if (typeof global.requestAnimationFrame === 'undefined') {
  global.requestAnimationFrame = (cb: FrameRequestCallback) => {
    return setTimeout(() => cb(performance.now()), 0) as unknown as number
  }
}

if (typeof global.cancelAnimationFrame === 'undefined') {
  global.cancelAnimationFrame = (id: number) => {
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

// Minimal ResizeObserver stub; tests that need to fire it can extend this.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (typeof global.ResizeObserver === 'undefined') {
  global.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver
}

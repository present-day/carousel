import { describe, expect, it } from 'vitest'

import {
  prefersReducedMotion,
  supportsScrollEnd,
  supportsSnapEvents,
} from './support'

describe('supportsSnapEvents', () => {
  it('is false in jsdom by default', () => {
    expect(supportsSnapEvents()).toBe(false)
  })

  it('is true when the event handler property exists', () => {
    Object.defineProperty(window, 'onscrollsnapchange', {
      value: null,
      configurable: true,
    })
    expect(supportsSnapEvents()).toBe(true)
    // @ts-expect-error cleanup of test-only property
    delete window.onscrollsnapchange
  })
})

describe('supportsScrollEnd', () => {
  it('is true in jsdom 29+', () => {
    expect(supportsScrollEnd()).toBe(true)
  })
})

describe('prefersReducedMotion', () => {
  it('is false when matchMedia is unavailable (jsdom)', () => {
    expect(prefersReducedMotion()).toBe(false)
  })

  it('reflects the media query when available', () => {
    const original = window.matchMedia
    window.matchMedia = ((query: string) =>
      ({
        matches: query.includes('reduce'),
      }) as MediaQueryList) as typeof window.matchMedia
    expect(prefersReducedMotion()).toBe(true)
    window.matchMedia = original
  })
})

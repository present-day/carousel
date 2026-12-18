import { describe, expect, it } from 'vitest'
import { getActiveFromScroll, getSnapPositions } from './snapMath'
import { CAROUSEL_ALIGN, CAROUSEL_ORIENTATION } from './types'

function fakeTrack(props: Partial<Record<string, number>> = {}): HTMLElement {
  return {
    clientWidth: 300,
    scrollWidth: 900,
    clientHeight: 0,
    scrollHeight: 0,
    ...props,
  } as unknown as HTMLElement
}

function fakeSlide(props: Partial<Record<string, number>> = {}): HTMLElement {
  return {
    offsetLeft: 0,
    offsetWidth: 300,
    offsetTop: 0,
    offsetHeight: 0,
    ...props,
  } as unknown as HTMLElement
}

describe('getActiveFromScroll', () => {
  it('returns 0 for empty positions', () => {
    expect(getActiveFromScroll(120, [])).toBe(0)
  })

  it('returns the exact match', () => {
    expect(getActiveFromScroll(300, [0, 300, 600])).toBe(1)
  })

  it('returns the nearest position between two snaps', () => {
    expect(getActiveFromScroll(140, [0, 300, 600])).toBe(0)
    expect(getActiveFromScroll(160, [0, 300, 600])).toBe(1)
  })

  it('clamps beyond the ends', () => {
    expect(getActiveFromScroll(-50, [0, 300, 600])).toBe(0)
    expect(getActiveFromScroll(9999, [0, 300, 600])).toBe(2)
  })
})

describe('getSnapPositions', () => {
  it('uses offsetLeft for horizontal start alignment', () => {
    const track = fakeTrack()
    const slides = [
      fakeSlide({ offsetLeft: 0 }),
      fakeSlide({ offsetLeft: 300 }),
      fakeSlide({ offsetLeft: 600 }),
    ]
    expect(
      getSnapPositions(
        track,
        slides,
        CAROUSEL_ALIGN.start,
        CAROUSEL_ORIENTATION.horizontal,
      ),
    ).toEqual([0, 300, 600])
  })

  it('measures from the right edge in RTL', () => {
    const track = fakeTrack()
    const slides = [0, -300, -600].map((offsetLeft) =>
      fakeSlide({ offsetLeft }),
    )
    expect(
      getSnapPositions(
        track,
        slides,
        CAROUSEL_ALIGN.start,
        CAROUSEL_ORIENTATION.horizontal,
        true,
      ),
    ).toEqual([0, 300, 600])
  })

  it('clamps positions to maxScroll', () => {
    // 4 half-width slides: last two both clamp to maxScroll = 600 - 300 = 300...
    const track = fakeTrack({ clientWidth: 300, scrollWidth: 600 })
    const slides = [
      fakeSlide({ offsetLeft: 0, offsetWidth: 150 }),
      fakeSlide({ offsetLeft: 150, offsetWidth: 150 }),
      fakeSlide({ offsetLeft: 300, offsetWidth: 150 }),
      fakeSlide({ offsetLeft: 450, offsetWidth: 150 }),
    ]
    expect(
      getSnapPositions(
        track,
        slides,
        CAROUSEL_ALIGN.start,
        CAROUSEL_ORIENTATION.horizontal,
      ),
    ).toEqual([0, 150, 300, 300])
  })

  it('centers slides for center alignment', () => {
    // Slide is 150 wide in a 300 viewport: target = offset - (300 - 150) / 2
    const track = fakeTrack({ clientWidth: 300, scrollWidth: 900 })
    const slides = [
      fakeSlide({ offsetLeft: 0, offsetWidth: 150 }),
      fakeSlide({ offsetLeft: 150, offsetWidth: 150 }),
      fakeSlide({ offsetLeft: 300, offsetWidth: 150 }),
    ]
    expect(
      getSnapPositions(
        track,
        slides,
        CAROUSEL_ALIGN.center,
        CAROUSEL_ORIENTATION.horizontal,
      ),
    ).toEqual([0, 75, 225])
  })

  it('uses offsetTop/offsetHeight for vertical orientation', () => {
    const track = fakeTrack({
      clientWidth: 0,
      scrollWidth: 0,
      clientHeight: 400,
      scrollHeight: 1200,
    })
    const slides = [
      fakeSlide({ offsetTop: 0, offsetHeight: 400 }),
      fakeSlide({ offsetTop: 400, offsetHeight: 400 }),
      fakeSlide({ offsetTop: 800, offsetHeight: 400 }),
    ]
    expect(
      getSnapPositions(
        track,
        slides,
        CAROUSEL_ALIGN.start,
        CAROUSEL_ORIENTATION.vertical,
      ),
    ).toEqual([0, 400, 800])
  })
})

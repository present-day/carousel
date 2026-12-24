import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Next, Prev } from './Buttons'
import { Carousel } from './Carousel'
import { Slide } from './Slide'

function renderCarousel(defaultSlide = 0) {
  return render(
    <Carousel aria-label="Demo" defaultSlide={defaultSlide}>
      <Slide>one</Slide>
      <Slide>two</Slide>
      <Slide>three</Slide>
      <Prev />
      <Next />
    </Carousel>,
  )
}

/** Give the track measurable layout so scrollToIndex has real targets. */
function mockLayout(slideWidth = 300) {
  const track = screen
    .getByRole('group', { name: 'Demo' })
    .querySelector('[data-orientation]') as HTMLElement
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

describe('Carousel.Prev / Carousel.Next', () => {
  it('disables Prev on the first slide and Next on the last', () => {
    renderCarousel(0)
    expect(
      screen.getByRole('button', { name: 'Previous slide' }),
    ).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next slide' })).toBeEnabled()
  })

  it('scrolls to the next slide on Next click', () => {
    renderCarousel(0)
    const track = mockLayout()
    const scrollTo = vi.spyOn(track, 'scrollTo')

    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }))

    expect(scrollTo).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' })
  })

  it('scrolls to the previous slide on Prev click', () => {
    renderCarousel(2)
    const track = mockLayout()
    const scrollTo = vi.spyOn(track, 'scrollTo')
    expect(screen.getByRole('button', { name: 'Next slide' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }))

    expect(scrollTo).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' })
  })

  it('lets Prev take back a Next that is still gliding', () => {
    renderCarousel(0)
    const track = mockLayout()
    const scrollTo = vi.spyOn(track, 'scrollTo').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }))
    const prev = screen.getByRole('button', { name: 'Previous slide' })
    expect(prev).toBeEnabled()
    fireEvent.click(prev)
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 0, behavior: 'smooth' })
    fireEvent(track, new Event('scrollend'))
    expect(prev).toBeDisabled()
  })

  it('keeps a Prev that the browser ends in mid-glide', () => {
    renderCarousel(0)
    const track = mockLayout()
    const scrollTo = vi.spyOn(track, 'scrollTo').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }))
    const prev = screen.getByRole('button', { name: 'Previous slide' })
    fireEvent.click(prev)
    track.scrollLeft = 200
    fireEvent(track, new Event('scrollend'))
    expect(screen.getByRole('group', { name: 'Demo' })).toHaveAttribute(
      'data-active-slide',
      '0',
    )
    expect(scrollTo).toHaveBeenCalledTimes(3)
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 0, behavior: 'smooth' })
    track.scrollLeft = 0
    fireEvent(track, new Event('scrollend'))
    expect(prev).toBeDisabled()
  })

  it('accepts custom labels and children', () => {
    render(
      <Carousel aria-label="Demo">
        <Slide>one</Slide>
        <Next aria-label="Forward">→</Next>
      </Carousel>,
    )
    expect(screen.getByRole('button', { name: 'Forward' })).toHaveTextContent(
      '→',
    )
  })
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Carousel } from './Carousel'
import { Slide } from './Slide'

describe('Carousel.Slide', () => {
  it('throws outside <Carousel>', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Slide>solo</Slide>)).toThrow(
      '<Carousel.Slide> must be used within <Carousel>',
    )
    spy.mockRestore()
  })

  it('renders slide ARIA and snap-align style', () => {
    render(
      <Carousel aria-label="Demo">
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Slide>three</Slide>
      </Carousel>,
    )
    const slide = screen.getByRole('group', { name: '2 of 3' })
    expect(slide).toHaveAttribute('aria-roledescription', 'slide')
    expect(slide).toHaveStyle({ scrollSnapAlign: 'start' })
    expect(slide.id).not.toBe('')
  })

  it('merges classNames.slide with its own className', () => {
    render(
      <Carousel classNames={{ slide: 'from-root' }}>
        <Slide className="from-slide">one</Slide>
      </Carousel>,
    )
    const slide = screen.getByRole('group', { name: '1 of 1' })
    expect(slide).toHaveClass('from-root', 'from-slide')
  })
})

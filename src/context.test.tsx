import '@testing-library/jest-dom/vitest'

import { render, screen } from '@testing-library/react'
import { useContext } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SlideIndexContext, useCarouselContext } from './context'

function NeedsCarousel() {
  useCarouselContext('Carousel.Markers')
  return null
}

function ShowsIndex() {
  return <span>{useContext(SlideIndexContext)}</span>
}

describe('useCarouselContext', () => {
  it('throws a descriptive error outside <Carousel>', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<NeedsCarousel />)).toThrow(
      '<Carousel.Markers> must be used within <Carousel>',
    )
    spy.mockRestore()
  })
})

describe('SlideIndexContext', () => {
  it('defaults to -1', () => {
    render(<ShowsIndex />)
    expect(screen.getByText('-1')).toBeInTheDocument()
  })
})

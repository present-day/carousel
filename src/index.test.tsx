import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Carousel } from './index'

describe('public API', () => {
  it('exposes the compound components', () => {
    expect(Carousel.Slide).toBeTypeOf('function')
    expect(Carousel.Markers).toBeTypeOf('function')
    expect(Carousel.Prev).toBeTypeOf('function')
    expect(Carousel.Next).toBeTypeOf('function')
  })

  it('compound Slide is recognized by the root partition', () => {
    render(
      <Carousel aria-label="Demo">
        <Carousel.Slide>one</Carousel.Slide>
        <Carousel.Markers />
      </Carousel>,
    )
    expect(screen.getByRole('group', { name: '1 of 1' })).toBeInTheDocument()
  })
})

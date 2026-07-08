import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Carousel } from './Carousel'
import { Slide } from './Slide'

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

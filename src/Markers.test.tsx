import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Carousel } from './Carousel'
import { Markers } from './Markers'
import { Slide } from './Slide'

function renderWithMarkers(props: Record<string, unknown> = {}) {
  return render(
    <Carousel aria-label="Demo" defaultSlide={1} {...props}>
      <Slide>one</Slide>
      <Slide>two</Slide>
      <Slide>three</Slide>
      <Markers />
    </Carousel>,
  )
}

describe('Carousel.Markers', () => {
  it('renders a tablist with one tab per slide and correct selection', () => {
    renderWithMarkers()
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(3)
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[0]).toHaveAttribute('aria-selected', 'false')
    expect(tabs[1]).toHaveAttribute('tabindex', '0')
    expect(tabs[0]).toHaveAttribute('tabindex', '-1')
    const slideTwo = screen.getByRole('group', { name: '2 of 3' })
    expect(tabs[1]).toHaveAttribute('aria-controls', slideTwo.id)
  })

  it('scrolls to the slide on marker click', () => {
    renderWithMarkers()
    const track = screen
      .getByRole('group', { name: 'Demo' })
      .querySelector('[data-orientation]') as HTMLElement
    const scrollTo = vi.spyOn(track, 'scrollTo')

    const tabs = screen.getAllByRole('tab')
    if (tabs[2]) fireEvent.click(tabs[2])

    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  it('moves selection and focus with arrow keys', () => {
    renderWithMarkers()
    const tablist = screen.getByRole('tablist')
    const track = screen
      .getByRole('group', { name: 'Demo' })
      .querySelector('[data-orientation]') as HTMLElement
    const scrollTo = vi.spyOn(track, 'scrollTo')
    const tabs = screen.getAllByRole('tab')

    fireEvent.keyDown(tablist, { key: 'ArrowRight' })
    expect(scrollTo).toHaveBeenCalledTimes(1)
    expect(tabs[2]).toHaveFocus()

    fireEvent.keyDown(tablist, { key: 'Home' })
    expect(scrollTo).toHaveBeenCalledTimes(2)
    expect(tabs[0]).toHaveFocus()
  })

  it('uses vertical arrow keys for vertical orientation', () => {
    renderWithMarkers({ orientation: 'vertical' })
    const tablist = screen.getByRole('tablist')
    expect(tablist).toHaveAttribute('aria-orientation', 'vertical')
    const track = screen
      .getByRole('group', { name: 'Demo' })
      .querySelector('[data-orientation]') as HTMLElement
    const scrollTo = vi.spyOn(track, 'scrollTo')

    fireEvent.keyDown(tablist, { key: 'ArrowRight' })
    expect(scrollTo).not.toHaveBeenCalled()

    fireEvent.keyDown(tablist, { key: 'ArrowDown' })
    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  it('supports custom marker content via renderMarker', () => {
    render(
      <Carousel aria-label="Demo">
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Markers
          renderMarker={(index, active) => (
            <span>{active ? `*${index}` : index}</span>
          )}
        />
      </Carousel>,
    )
    expect(screen.getByText('*0')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
  })

  it('renders nothing with one slide', () => {
    render(
      <Carousel aria-label="Demo">
        <Slide>one</Slide>
        <Markers />
      </Carousel>,
    )
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
  })

  it('clamps an out-of-bounds defaultSlide so a marker keeps a valid roving tabindex', () => {
    render(
      <Carousel aria-label="Demo" defaultSlide={10}>
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Slide>three</Slide>
        <Markers />
      </Carousel>,
    )
    expect(screen.getByRole('group', { name: 'Demo' })).toHaveAttribute(
      'data-active-slide',
      '2',
    )
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(3)
    expect(tabs[2]).toHaveAttribute('tabindex', '0')
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true')
  })

  it('applies marker classNames including the active variant', () => {
    render(
      <Carousel aria-label="Demo" defaultSlide={1}>
        <Slide>one</Slide>
        <Slide>two</Slide>
        <Markers classNames={{ list: 'l', marker: 'm', markerActive: 'ma' }} />
      </Carousel>,
    )
    expect(screen.getByRole('tablist')).toHaveClass('l')
    const tabs = screen.getAllByRole('tab')
    expect(tabs[0]).toHaveClass('m')
    expect(tabs[0]).not.toHaveClass('ma')
    expect(tabs[1]).toHaveClass('m', 'ma')
  })
})

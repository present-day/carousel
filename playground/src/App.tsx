import { Carousel } from '@present-day/carousel'
import { useState } from 'react'

const COLORS = ['#e63946', '#457b9d', '#2a9d8f', '#e9c46a', '#9b5de5']

export function App() {
  const [current, setCurrent] = useState(0)

  return (
    <main>
      <h1>@present-day/carousel</h1>

      <h2>Horizontal, one per page (settled: {current})</h2>
      <Carousel
        aria-label="Horizontal demo"
        onSlideChange={setCurrent}
        classNames={{ root: 'carousel' }}
      >
        {COLORS.map((color, i) => (
          <Carousel.Slide
            key={color}
            className="slide"
            style={{ background: color }}
          >
            {i + 1}
          </Carousel.Slide>
        ))}
        <Carousel.Markers
          classNames={{
            list: 'dots',
            marker: 'dot',
            markerActive: 'dot-active',
          }}
        />
        <div className="nav">
          <Carousel.Prev>←</Carousel.Prev>
          <Carousel.Next>→</Carousel.Next>
        </div>
      </Carousel>

      <h2>Horizontal, two per page, center-aligned</h2>
      <Carousel
        aria-label="Multi-slide demo"
        align="center"
        classNames={{ root: 'carousel' }}
      >
        {COLORS.map((color, i) => (
          <Carousel.Slide
            key={color}
            className="slide slide-half"
            style={{ background: color }}
          >
            {i + 1}
          </Carousel.Slide>
        ))}
        <Carousel.Markers
          classNames={{
            list: 'dots',
            marker: 'dot',
            markerActive: 'dot-active',
          }}
        />
      </Carousel>

      <h2>Vertical</h2>
      <Carousel
        aria-label="Vertical demo"
        orientation="vertical"
        classNames={{ root: 'carousel', track: 'vertical-track' }}
      >
        {COLORS.slice(0, 3).map((color, i) => (
          <Carousel.Slide
            key={color}
            className="slide"
            style={{ background: color }}
          >
            {i + 1}
          </Carousel.Slide>
        ))}
        <Carousel.Markers
          classNames={{
            list: 'dots',
            marker: 'dot',
            markerActive: 'dot-active',
          }}
        />
      </Carousel>
    </main>
  )
}

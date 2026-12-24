import { Carousel, type CarouselProps } from '@present-day/carousel'
import * as React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './style.css'
import { ssrTree } from './tree.mjs'

const params = new URLSearchParams(location.search)
document.documentElement.dir = params.get('dir') ?? 'ltr'
document.documentElement.style.fontSize = params.get('text') ?? ''

const vertical = params.has('vertical')
const half = params.has('half')

function Demo(props: Partial<CarouselProps>) {
  const [settled, setSettled] = React.useState<number[]>([])
  return (
    <div className="page">
      <h1>Photos</h1>
      <Carousel
        aria-label="Photos"
        orientation={vertical ? 'vertical' : 'horizontal'}
        align={half ? 'center' : 'start'}
        onSlideChange={(index) => setSettled((log) => [...log, index])}
        classNames={{
          track: vertical ? 'vertical-track' : undefined,
          slide: ['slide', half && 'half', params.has('third') && 'third']
            .filter(Boolean)
            .join(' '),
        }}
        {...props}
      >
        {['One', 'Two', 'Three', 'Four', 'Five'].map((name) => (
          <Carousel.Slide key={name}>{name}</Carousel.Slide>
        ))}
        <div className="nav">
          <Carousel.Prev>Previous</Carousel.Prev>
          <Carousel.Next>Next</Carousel.Next>
        </div>
        <Carousel.Markers
          classNames={{
            list: 'markers',
            marker: 'marker',
            markerActive: 'marker-active',
          }}
        />
      </Carousel>
      <output data-testid="log">{settled.join(',')}</output>
    </div>
  )
}

function Controlled() {
  const [slide, setSlide] = React.useState(0)
  return (
    <>
      <button type="button" onClick={() => setSlide(3)}>
        Jump to four
      </button>
      <button type="button" onClick={() => setSlide(0)}>
        Back to one
      </button>
      <Demo slide={slide} onSlideChange={setSlide} />
    </>
  )
}

const root = document.getElementById('root') as HTMLElement
const ssr = (window as { ssrHtml?: string }).ssrHtml
if (ssr) {
  root.innerHTML = ssr
  hydrateRoot(root, ssrTree(React, { Carousel }), {
    onRecoverableError: (error) => console.error(error),
  })
} else {
  createRoot(root).render(
    params.has('controlled') ? (
      <Controlled />
    ) : (
      <Demo defaultSlide={Number(params.get('start') ?? 0)} />
    ),
  )
}

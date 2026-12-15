import type { Meta, StoryObj } from '@storybook/react-vite'
import { type ReactNode, useState } from 'react'
import {
  CAROUSEL_ALIGN,
  CAROUSEL_ORIENTATION,
  Carousel,
  type CarouselProps,
} from '../src'

import './demo.css'

const COLORS = ['#e63946', '#457b9d', '#2a9d8f', '#e9c46a', '#9b5de5']

const DOTS = {
  list: 'demo-dots',
  marker: 'demo-dot',
  markerActive: 'demo-dot--active',
}

type StoryArgs = Pick<
  CarouselProps,
  'orientation' | 'align' | 'defaultSlide' | 'onSlideChange' | 'aria-label'
> & {
  slideCount: number
  slidesPerPage: 1 | 2
  showMarkers: boolean
  showButtons: boolean
}

// A plain function, not a component: Carousel only places direct
// Carousel.Slide children in its track, so a wrapper component would
// leave the slides outside it.
function slides(count: number, half = false) {
  return COLORS.slice(0, count).map((color, i) => (
    <Carousel.Slide
      key={color}
      className={half ? 'demo-slide demo-slide--half' : 'demo-slide'}
      style={{ background: color }}
    >
      {i + 1}
    </Carousel.Slide>
  ))
}

function Nav() {
  return (
    <div className="demo-nav">
      <Carousel.Prev>←</Carousel.Prev>
      <Carousel.Next>→</Carousel.Next>
    </div>
  )
}

function Demo({
  slideCount,
  slidesPerPage,
  showMarkers,
  showButtons,
  onSlideChange,
  ...props
}: StoryArgs) {
  const [settled, setSettled] = useState(props.defaultSlide ?? 0)
  const vertical = props.orientation === CAROUSEL_ORIENTATION.vertical
  return (
    <>
      <p className="demo-readout">Settled: {settled}</p>
      <Carousel
        {...props}
        onSlideChange={(index) => {
          setSettled(index)
          onSlideChange?.(index)
        }}
        classNames={{
          root: 'demo-carousel',
          track: vertical ? 'demo-vertical-track' : undefined,
        }}
      >
        {slides(slideCount, slidesPerPage === 2)}
        {showMarkers && <Carousel.Markers classNames={DOTS} />}
        {showButtons && <Nav />}
      </Carousel>
    </>
  )
}

const meta = {
  title: 'Carousel',
  args: {
    'aria-label': 'Demo carousel',
    orientation: CAROUSEL_ORIENTATION.horizontal,
    align: CAROUSEL_ALIGN.start,
    defaultSlide: 0,
    slideCount: COLORS.length,
    slidesPerPage: 1,
    showMarkers: true,
    showButtons: true,
  },
  argTypes: {
    orientation: {
      control: 'inline-radio',
      options: Object.values(CAROUSEL_ORIENTATION),
    },
    align: { control: 'inline-radio', options: Object.values(CAROUSEL_ALIGN) },
    defaultSlide: {
      control: { type: 'number', min: 0, max: COLORS.length - 1, step: 1 },
      description: 'Initial slide (read on mount; remount to reapply)',
    },
    slideCount: {
      control: { type: 'range', min: 1, max: COLORS.length, step: 1 },
    },
    slidesPerPage: {
      control: 'inline-radio',
      options: [1, 2],
      description: 'Demo slide width: 100% or 50% (sizing is plain CSS)',
    },
    showMarkers: { control: 'boolean' },
    showButtons: { control: 'boolean' },
    onSlideChange: { action: 'slideChange' },
  },
  // Remount when the axis or initial slide changes so the new
  // `defaultSlide`, scroll position, and settled readout apply cleanly.
  render: (args) => (
    <Demo key={`${args.orientation}-${args.defaultSlide}`} {...args} />
  ),
} satisfies Meta<StoryArgs>

export default meta
type Story = StoryObj<typeof meta>

/** Every prop wired to a control. */
export const Playground: Story = {}

/** One slide per page with markers, prev/next buttons, and a settled readout. */
export const Horizontal: Story = {
  args: { 'aria-label': 'Horizontal demo' },
}

/** Two slides per page, snapped to the center. */
export const TwoPerPageCentered: Story = {
  args: {
    'aria-label': 'Multi-slide demo',
    align: CAROUSEL_ALIGN.center,
    slidesPerPage: 2,
    showButtons: false,
  },
}

/** Vertical scroll axis. The track class constrains the height. */
export const Vertical: Story = {
  args: {
    'aria-label': 'Vertical demo',
    orientation: CAROUSEL_ORIENTATION.vertical,
    slideCount: 3,
    showButtons: false,
  },
}

/** Starts on a later slide via `defaultSlide`. */
export const DefaultSlide: Story = {
  args: { 'aria-label': 'Default slide demo', defaultSlide: 2 },
}

/** A single slide: markers render nothing and both buttons are disabled. */
export const SingleSlide: Story = {
  args: { 'aria-label': 'Single slide demo', slideCount: 1 },
}

/** The parent owns the active slide through `slide` and `onSlideChange`. */
export const Controlled: Story = {
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [slide, setSlide] = useState(0)
    return (
      <>
        <div className="demo-nav" style={{ marginBottom: 12 }}>
          {COLORS.map((color, i) => (
            <button
              key={color}
              type="button"
              aria-pressed={slide === i}
              onClick={() => setSlide(i)}
            >
              Go to {i + 1}
            </button>
          ))}
        </div>
        <p className="demo-readout">slide: {slide}</p>
        <Carousel
          aria-label="Controlled demo"
          slide={slide}
          onSlideChange={setSlide}
          classNames={{ root: 'demo-carousel' }}
        >
          {slides(COLORS.length)}
          <Carousel.Markers classNames={DOTS} />
        </Carousel>
      </>
    )
  },
}

/** Fully custom marker content through `renderMarker`. */
export const CustomMarkers: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <Carousel
      aria-label="Custom markers demo"
      classNames={{ root: 'demo-carousel' }}
    >
      {slides(COLORS.length)}
      <Carousel.Markers
        aria-label="Thumbnails"
        classNames={{
          list: 'demo-thumbs',
          marker: 'demo-thumb',
          markerActive: 'demo-thumb--active',
        }}
        renderMarker={(index) => (
          <span
            style={{
              display: 'grid',
              placeItems: 'center',
              height: '100%',
              borderRadius: 4,
              background: COLORS[index],
            }}
          >
            {index + 1}
          </span>
        )}
      />
      <Nav />
    </Carousel>
  ),
}

const THUMBS = {
  list: 'demo-thumbs',
  marker: 'demo-thumb',
  markerActive: 'demo-thumb--active',
}

function thumb(index: number) {
  return (
    <span className="demo-thumb-fill" style={{ background: COLORS[index] }}>
      {index + 1}
    </span>
  )
}

const OVERVIEW_PANELS = [
  { label: 'orientation="horizontal"', props: {}, markers: DOTS },
  {
    label: 'align="center", two per page',
    props: { align: CAROUSEL_ALIGN.center },
    half: true,
    markers: DOTS,
  },
  {
    label: 'orientation="vertical"',
    props: { orientation: CAROUSEL_ORIENTATION.vertical },
    markers: DOTS,
  },
  {
    label: 'Markers with renderMarker',
    props: {},
    markers: THUMBS,
    renderMarker: thumb,
  },
] satisfies {
  label: string
  props: Partial<CarouselProps>
  half?: boolean
  markers: typeof DOTS
  renderMarker?: (index: number) => ReactNode
}[]

/** Every option at once, as captured for the README. */
export const Overview: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="demo-overview">
      {OVERVIEW_PANELS.map(({ label, props, markers, ...panel }) => (
        <figure key={label}>
          <figcaption className="demo-caption">{label}</figcaption>
          <Carousel
            {...props}
            aria-label={label}
            classNames={{
              root: 'demo-carousel',
              track:
                props.orientation === CAROUSEL_ORIENTATION.vertical
                  ? 'demo-vertical-track'
                  : undefined,
            }}
          >
            {slides(COLORS.length, 'half' in panel)}
            <Carousel.Markers
              classNames={markers}
              renderMarker={
                'renderMarker' in panel ? panel.renderMarker : undefined
              }
            />
            <Nav />
          </Carousel>
        </figure>
      ))}
    </div>
  ),
}

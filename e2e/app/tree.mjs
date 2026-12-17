/** Plain JavaScript, so Node can render it on the server without a build. */
export const ssrTree = ({ createElement: h }, { Carousel }) =>
  h(
    Carousel,
    { 'aria-label': 'Photos', defaultSlide: 1 },
    h(Carousel.Slide, { key: 1, className: 'slide' }, 'One'),
    h(Carousel.Slide, { key: 2, className: 'slide' }, 'Two'),
    h(Carousel.Slide, { key: 3, className: 'slide' }, 'Three'),
    h(Carousel.Markers, { key: 'markers' }),
    h(Carousel.Prev, { key: 'prev' }, 'Back'),
    h(Carousel.Next, { key: 'next' }, 'Next'),
  )

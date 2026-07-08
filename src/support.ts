/** Scroll-snap events: Chrome/Edge 129+, Safari 18.2+. Firefox: not yet. */
export function supportsSnapEvents(): boolean {
  return typeof window !== 'undefined' && 'onscrollsnapchange' in window
}

export function supportsScrollEnd(): boolean {
  return typeof window !== 'undefined' && 'onscrollend' in window
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  )
}

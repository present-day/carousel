import { useEffect, useLayoutEffect } from 'react'

/**
 * `useLayoutEffect` in the browser, `useEffect` on the server. This package
 * renders on the server (SSR), where `useLayoutEffect` triggers a React
 * warning because there is no DOM to measure/mutate synchronously against.
 * `window` is only ever read here for the environment check, never accessed
 * eagerly at module scope beyond `typeof`.
 */
export const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect

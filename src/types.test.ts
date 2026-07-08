import { describe, expect, it } from 'vitest'

import { CAROUSEL_ALIGN, CAROUSEL_ORIENTATION } from './types'

describe('type constants', () => {
  it('exposes both orientations', () => {
    expect(CAROUSEL_ORIENTATION).toEqual({
      horizontal: 'horizontal',
      vertical: 'vertical',
    })
  })

  it('exposes both alignments', () => {
    expect(CAROUSEL_ALIGN).toEqual({ start: 'start', center: 'center' })
  })
})

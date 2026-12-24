import { expect, type Page, test } from '@playwright/test'
import { finger, random, randomSeeds } from './helpers'

const QUERIES = [
  '',
  'controlled',
  'vertical',
  'half',
  'dir=rtl',
  'controlled&vertical',
  'controlled&half',
  'controlled&dir=rtl',
  'controlled&third',
]
/** A button's text, or `•` and a marker's number. */
const BUTTONS = ['Next', 'Previous', 'Jump to four', 'Back to one', '•1', '•5']
const GAPS = [0, 8, 20, 40, 80, 150, 250, 400, 700]

/** Presses each button from the page, waiting its gap in ms afterwards. */
const press = (page: Page, presses: (readonly [string, number])[]) =>
  page.evaluate(async (presses) => {
    for (const [name, gap] of presses) {
      const target = name.startsWith('•')
        ? document.querySelectorAll('.marker')[Number(name.slice(1)) - 1]
        : [...document.querySelectorAll('button')].find(
            (button) => button.textContent?.trim() === name,
          )
      if (target instanceof HTMLElement) target.click()
      if (gap) await new Promise((resolve) => setTimeout(resolve, gap))
    }
  }, presses)

const read = (page: Page) =>
  page.evaluate(() => {
    const query = location.search
    const vertical = query.includes('vertical')
    const track = document.querySelector('.slide')?.parentElement
    if (!track) throw new Error('No track')
    const box = track.getBoundingClientRect()
    const offsets = [...document.querySelectorAll('.slide')].map((slide) => {
      const { left, right, top } = slide.getBoundingClientRect()
      if (query.includes('half'))
        return (left + right - box.left - box.right) / 2
      if (vertical) return top - box.top
      return query.includes('rtl') ? box.right - right : left - box.left
    })
    const at = vertical ? track.scrollTop : Math.abs(track.scrollLeft)
    const end = vertical
      ? track.scrollHeight - track.clientHeight
      : track.scrollWidth - track.clientWidth
    return {
      vertical,
      near: offsets.findIndex((offset) => Math.abs(offset) <= 2),
      atStart: at <= 2,
      atEnd: at >= end - 2,
      marker: [...document.querySelectorAll('.marker')].findIndex((marker) =>
        marker.className.includes('marker-active'),
      ),
      center: { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 },
      width: innerWidth,
      height: innerHeight,
    }
  })

/** What is wrong with a carousel at rest, if anything. */
function wrong({
  near,
  atStart,
  atEnd,
  marker,
}: Awaited<ReturnType<typeof read>>) {
  if (near === -1) {
    if (atEnd) return null
    if (!atStart) return 'between slides'
    return marker === 0 ? null : `at the start, but on marker ${marker + 1}`
  }
  if (marker === near || (atEnd && marker >= near)) return null
  return `on slide ${near + 1}, but on marker ${marker + 1}`
}

for (const seed of randomSeeds()) {
  test(`random use, seed ${seed}`, async ({ page }, { project }) => {
    const { below, pick } = random(seed)
    const query = pick(QUERIES)
    const log: string[] = []
    await page.goto(`/?${query}`)

    const steps = 3 + below(6)
    if (project.name !== 'touch') {
      const presses = Array.from(
        { length: steps },
        () => [pick(BUTTONS), pick(GAPS)] as const,
      )
      log.push(...presses.map(([name, gap]) => `${name}, ${gap}ms`))
      await press(page, presses)
    } else {
      const touching = await finger(page)
      for (let step = 0; step < steps; step++) {
        if (below(10) < 3) {
          const name = pick(BUTTONS)
          log.push(name)
          await press(page, [[name, 0]])
        } else {
          const { center, vertical, width, height } = await read(page)
          const by = pick([-260, -120, -40, 40, 120, 260])
          const moves = 1 + below(8)
          const held = below(8) === 0 ? pick(BUTTONS) : null
          log.push(`swipe ${by} in ${moves}${held ? `, ${held} held` : ''}`)
          await touching.down(center)
          await touching.move(
            vertical
              ? {
                  x: center.x,
                  y: Math.min(height - 2, Math.max(2, center.y + by)),
                }
              : {
                  x: Math.min(width - 2, Math.max(2, center.x + by)),
                  y: center.y,
                },
            moves,
          )
          if (held) await press(page, [[held, 0]])
          await touching.up()
        }
        const gap = pick([0, 15, 50, 120, 250, 600])
        log.push(`${gap}ms`)
        await page.waitForTimeout(gap)
      }
    }

    let found: string | null = null
    for (let calm = 0, reads = 0; calm < 5 && reads < 30; reads++) {
      await page.waitForTimeout(150)
      found = wrong(await read(page))
      calm = found ? 0 : calm + 1
    }
    expect(
      found,
      `random use failed: seed ${seed} in ${project.name} (?${query}) ended ${found}: ${log.join(', ')}`,
    ).toBeNull()
  })
}

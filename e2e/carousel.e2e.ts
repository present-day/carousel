import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import {
  centerOf,
  expectNoAxeViolations,
  expectOnScreen,
  settled,
  swipe,
} from './helpers'

const track = (page: Page) => page.locator('[data-orientation]')
const root = (page: Page) => page.locator('[aria-roledescription="carousel"]')
const slide = (page: Page, n: number) =>
  page.locator('[aria-roledescription="slide"]').nth(n)
const next = (page: Page) => page.getByRole('button', { name: 'Next slide' })
const prev = (page: Page) =>
  page.getByRole('button', { name: 'Previous slide' })

/** The slide is the active one, and is the one on screen. */
async function expectAt(page: Page, n: number) {
  await expect(root(page)).toHaveAttribute('data-active-slide', String(n))
  await settled(track(page))
  await expect(root(page)).toHaveAttribute('data-active-slide', String(n))
  const gap = await slide(page, n).evaluate((el) => {
    const track = el.parentElement as HTMLElement
    const a = el.getBoundingClientRect()
    const b = track.getBoundingClientRect()
    return Math.max(Math.abs(a.left - b.left), Math.abs(a.top - b.top))
  })
  expect(gap).toBeLessThanOrEqual(1)
}

const tabTo = async (page: Page, name: string | RegExp) => {
  const target = page
    .getByRole('button', { name })
    .or(page.getByRole('tab', { name }))
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate((el) => el === document.activeElement)) return
  }
  throw new Error(`Tab never reached ${name}`)
}

test.describe('gesture', () => {
  test('a wheel scroll moves one slide and snaps', async ({ page }, {
    project,
  }) => {
    test.skip(project.name === 'touch')
    await page.goto('/')
    await track(page).hover()
    const { width } = (await track(page).boundingBox()) ?? { width: 0 }
    await page.mouse.wheel(width * 0.8, 0)
    await expectAt(page, 1)
    await expect(page.getByTestId('log')).toHaveText('1')
  })

  test('a swipe moves one slide and snaps', async ({ page }, { project }) => {
    test.skip(project.name !== 'touch')
    await page.goto('/')
    const { x, y } = await centerOf(track(page))
    await swipe(page, { x: x + 120, y }, { x: x - 120, y })
    await expectAt(page, 1)
    await swipe(page, { x: x - 120, y }, { x: x + 120, y })
    await expectAt(page, 0)
  })

  test('a vertical swipe on the slides scrolls the page', async ({ page }, {
    project,
  }) => {
    test.skip(project.name !== 'touch')
    await page.goto('/')
    const { x, y } = await centerOf(track(page))
    await swipe(page, { x, y: y + 60 }, { x, y: y - 100 })
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(40)
    await expectAt(page, 0)
  })

  test('a vertical carousel moves by wheel', async ({ page }, { project }) => {
    test.skip(project.name === 'touch')
    await page.goto('/?vertical')
    await track(page).hover()
    await page.mouse.wheel(0, 130)
    await expectAt(page, 1)
  })

  test('opens on the default slide', async ({ page }) => {
    await page.goto('/?start=2')
    await expectAt(page, 2)
  })

  test('follows a controlled slide', async ({ page }) => {
    await page.goto('/?controlled')
    await page.getByRole('button', { name: 'Jump to four' }).click()
    await expectAt(page, 3)
  })

  test('goes back when a controlled slide is set back mid-scroll', async ({
    page,
  }) => {
    await page.goto('/?controlled')
    await page.getByRole('button', { name: 'Jump to four' }).click()
    await expect
      .poll(() => track(page).evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(0)
    await page
      .getByRole('button', { name: 'Back to one' })
      .evaluate((button: HTMLElement) => button.click())
    await expectAt(page, 0)
  })
})

test('Previous takes back a Next from the first slide straight away', async ({
  page,
}) => {
  await page.goto('/?controlled')
  await next(page).click()
  await page
    .getByRole('button', { name: 'Previous' })
    .evaluate((button: HTMLElement) => button.click())
  await page.waitForTimeout(1000)
  await expectAt(page, 0)
})

test('a controlled slide hears of the user going back mid-scroll', async ({
  page,
}) => {
  await page.goto('/?controlled')
  await page.getByRole('button', { name: 'Jump to four' }).click()
  await expect
    .poll(() => track(page).evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0)
  await page
    .getByRole('tab', { name: 'Go to slide 1' })
    .evaluate((marker: HTMLElement) => marker.click())
  await expectAt(page, 0)
})

test.describe('keyboard', () => {
  test('the buttons reach every slide and focus is never lost', async ({
    page,
  }) => {
    await page.goto('/')
    await tabTo(page, 'Next slide')
    for (const n of [1, 2, 3, 4]) {
      await page.keyboard.press('Enter')
      await expectAt(page, n)
    }
    await expect(next(page)).toBeDisabled()
    const lost = () =>
      page.evaluate(
        () =>
          [null, document.body].includes(
            document.activeElement as HTMLElement | null,
          ) || (document.activeElement as HTMLButtonElement).disabled === true,
      )
    expect(await lost()).toBe(false)
    await tabTo(page, 'Previous slide')
    for (const n of [3, 2, 1, 0]) {
      await page.keyboard.press('Space')
      await expectAt(page, n)
    }
    expect(await lost()).toBe(false)
  })

  test('arrows, Home and End move through the markers', async ({ page }) => {
    await page.goto('/')
    await tabTo(page, 'Go to slide 1')
    const steps: [string, number][] = [
      ['ArrowRight', 1],
      ['ArrowRight', 2],
      ['ArrowLeft', 1],
      ['End', 4],
      ['Home', 0],
    ]
    for (const [key, n] of steps) {
      await page.keyboard.press(key)
      await expectAt(page, n)
      await expect(
        page.getByRole('tab', { name: `Go to slide ${n + 1}` }),
      ).toBeFocused()
    }
  })

  test('the track itself scrolls with the arrow keys', async ({ page }) => {
    await page.goto('/')
    await track(page).focus()
    await expect(track(page)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expectAt(page, 1)
  })
})

test.describe('interrupting', () => {
  test('two quick presses of Next move two slides', async ({ page }) => {
    await page.goto('/')
    await next(page).evaluate((el: HTMLElement) => {
      el.click()
      el.click()
    })
    await expectAt(page, 2)
  })

  for (const query of ['half', 'third'])
    test(`one press always moves, with several in view (${query})`, async ({
      page,
    }) => {
      await page.goto(`/?${query}`)
      const at = () => track(page).evaluate((el) => Math.round(el.scrollLeft))
      const end = await track(page).evaluate(
        (el) => el.scrollWidth - el.clientWidth,
      )
      for (let i = 0; i < 5 && (await at()) < end - 1; i++) {
        const before = await at()
        await next(page).click()
        await expect.poll(at).toBeGreaterThan(before)
        await settled(track(page))
      }
      expect(await at()).toBeGreaterThanOrEqual(end - 1)
      // Nothing is left to show, so this press goes nowhere.
      await next(page).evaluate((el: HTMLElement) => el.click())
      await settled(track(page))
      await prev(page).click()
      await expect.poll(at).toBeLessThan(end - 1)
    })

  test('a move to a slide that shares the end reports one slide', async ({
    page,
  }) => {
    await page.goto('/?third')
    await page.getByRole('tab', { name: 'Go to slide 5' }).click()
    await settled(track(page))
    await page.waitForTimeout(400)
    await expect(page.getByTestId('log')).toHaveText(/^\d$/)
  })

  test('pressing Back mid-scroll returns to the first slide', async ({
    page,
  }) => {
    await page.goto('/')
    await next(page).click()
    await expect(prev(page)).toBeEnabled()
    await prev(page).evaluate((el: HTMLElement) => el.click())
    await expectAt(page, 0)
  })

  test('Next counts from where the user stopped a glide', async ({ page }) => {
    await page.goto('/')
    await next(page).click()
    await expect
      .poll(() => track(page).evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(0)
    await track(page).evaluate((el) => {
      el.scrollTo({ left: 0, behavior: 'instant' })
    })
    await settled(track(page))
    await page.waitForTimeout(300)
    await next(page).click()
    await expectAt(page, 1)
  })

  test('a finger landing mid-scroll leaves it on a slide', async ({ page }, {
    project,
  }) => {
    test.skip(project.name !== 'touch')
    await page.goto('/')
    const { x, y } = await centerOf(track(page))
    await page.getByRole('tab', { name: 'Go to slide 5' }).click()
    await page.waitForTimeout(100)
    await swipe(page, { x, y }, { x: x + 60, y }, 4)
    await settled(track(page))
    const n = Number(await root(page).getAttribute('data-active-slide'))
    await expectAt(page, n)
  })
})

test('reduced motion jumps instead of gliding', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const moved = await next(page).evaluate(async (el: HTMLElement) => {
    const track = document.querySelector('[data-orientation]') as HTMLElement
    el.click()
    await new Promise(requestAnimationFrame)
    return track.scrollLeft / track.clientWidth
  })
  expect(moved).toBeCloseTo(1, 1)
  await expectAt(page, 1)
})

test.describe('right to left', () => {
  test('buttons move the way they say', async ({ page }) => {
    await page.goto('/?dir=rtl')
    await expectAt(page, 0)
    await next(page).click()
    await expectAt(page, 1)
    await next(page).click()
    await expectAt(page, 2)
    await prev(page).click()
    await expectAt(page, 1)
  })

  test('the left arrow goes forward', async ({ page }) => {
    await page.goto('/?dir=rtl')
    await tabTo(page, 'Go to slide 1')
    await page.keyboard.press('ArrowLeft')
    await expectAt(page, 1)
    await page.keyboard.press('ArrowRight')
    await expectAt(page, 0)
  })

  test('opens on the default slide', async ({ page }) => {
    await page.goto('/?dir=rtl&start=2')
    await expectAt(page, 2)
  })
})

test('every control is usable on a 568x320 screen', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 })
  await page.goto('/')
  await expectOnScreen(track(page))
  for (const control of [next(page), page.getByRole('tab').last()]) {
    await control.scrollIntoViewIfNeeded()
    await expectOnScreen(control)
    await control.click()
  }
  await expectAt(page, 4)
  await expectNoAxeViolations(page)
})

test('still works with text at 200%', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?text=200%25')
  await next(page).click()
  await expectAt(page, 1)
  await expectOnScreen(next(page))
  await expectOnScreen(page.getByRole('tab').last())
  const clipped = await page
    .getByRole('button')
    .evaluateAll((els) => els.some((el) => el.scrollWidth > el.clientWidth + 1))
  expect(clipped).toBe(false)
})

test.describe('semantics', () => {
  for (const query of ['/', '/?vertical', '/?half', '/?dir=rtl', '/?start=4'])
    test(`no axe violations at ${query}`, async ({ page }) => {
      await page.goto(query)
      await settled(track(page))
      await expectNoAxeViolations(page)
    })

  test('names the carousel, its slides and the current marker', async ({
    page,
  }) => {
    await page.goto('/?start=1')
    await expect(root(page)).toHaveAccessibleName('Photos')
    await expect(page.getByRole('group', { name: '2 of 5' })).toBeVisible()
    await expect(
      page.getByRole('tab', { selected: true }),
    ).toHaveAccessibleName('Go to slide 2')
  })

  test('the scrolling track has a role and a name when focused', async ({
    page,
  }) => {
    await page.goto('/')
    await track(page).focus()
    await expect(page.getByRole('region', { name: 'Photos' })).toBeFocused()
  })
})

test.describe('server rendering', () => {
  const render = (load: string) =>
    execFileSync(
      'node',
      [
        '--input-type=module',
        '-e',
        `import * as React from 'react'
         import { renderToString } from 'react-dom/server'
         import { createRequire } from 'node:module'
         import { ssrTree } from './e2e/app/tree.mjs'
         const require = createRequire(import.meta.url)
         const lib = ${load}
         process.stdout.write(renderToString(ssrTree(React, lib)))`,
      ],
      { cwd: path.join(__dirname, '..'), encoding: 'utf8' },
    )

  test('loads and renders in Node, as ESM and CommonJS', () => {
    const html = render(`await import('./dist/index.mjs')`)
    expect(html).toContain('aria-roledescription="carousel"')
    expect(render(`require('./dist/index.js')`)).toBe(html)
  })

  test('hydrates without a mismatch', async ({ page }) => {
    const problems: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text())
    })
    page.on('pageerror', (error) => problems.push(error.message))
    const html = render(`await import('./dist/index.mjs')`)
    await page.addInitScript((value) => {
      ;(window as { ssrHtml?: string }).ssrHtml = value
    }, html)
    await page.goto('/')
    await expectAt(page, 1)
    await next(page).click()
    await expectAt(page, 2)
    expect(problems).toEqual([])
  })
})

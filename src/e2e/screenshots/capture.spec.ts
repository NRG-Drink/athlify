import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { demoTime, demoUser, texts } from './demo'
import { shots, type Shot } from './shots'

const directory = resolve(__dirname, '../../../help/src/assets/screenshots')

/** Time for chart animations and late layout, which have no event to wait for. */
const SETTLE_MS = 1500

/** How long the access token seems valid to the application. */
const TOKEN_LIFETIME_MS = 30 * 60 * 1000

/**
 * The server dates the access token by the real clock. Months ahead of the demo clock, the refresh timer
 * would overflow and fire without end, so the expiry is moved to shortly after the demo time.
 */
async function useDemoExpiry(page: Page) {
  const expiresAt = new Date(new Date(demoTime).getTime() + TOKEN_LIFETIME_MS).toISOString()
  await page.route(/\/auth\/(login|refresh)$/, async (route) => {
    const response = await route.fetch()
    if (!response.ok()) return route.fulfill({ response })
    const body = (await response.json()) as Record<string, unknown>
    await route.fulfill({ response, json: { ...body, expiresAt } })
  })
}

/** The same sequence in every run, so that random choices such as the sign-in background stay the same. */
async function useSeededRandom(page: Page) {
  await page.addInitScript(() => {
    let state = 354
    Math.random = () => {
      state = (state * 48271) % 2147483647
      return state / 2147483647
    }
  })
}

/** The photos behind the sign-in page show a real person and may not leave the application. */
const withoutPhotos = (page: Page) =>
  page.route(/\/ride-[^/]*\.webp$/, (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1440"><rect width="100%" height="100%" fill="#2b4a6f"/></svg>',
    }),
  )

async function signIn(page: Page, account: { username: string; password: string } = demoUser) {
  await page.goto('/login')
  await page.getByLabel(texts.auth.login.username, { exact: true }).fill(account.username)
  await page.getByLabel(texts.auth.login.password, { exact: true }).fill(account.password)
  await page.getByRole('button', { name: texts.auth.login.submit }).click()
  await expect(page).toHaveURL('/dashboard')
}

/** Waits until two captures in a row are equal and returns that image. */
async function stableScreenshot(page: Page, shot: Shot): Promise<Buffer> {
  const options = { animations: 'disabled', caret: 'hide' } as const
  const capture = () =>
    shot.crop ? shot.crop(page).screenshot(options) : page.screenshot({ ...options, clip: shot.clip })
  let previous = await capture()
  await expect(async () => {
    const current = await capture()
    const unchanged = current.equals(previous)
    previous = current
    expect(unchanged).toBeTruthy()
  }).toPass({ intervals: [500] })
  return previous
}

async function settle(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(SETTLE_MS)
}

test.beforeAll(() => mkdirSync(directory, { recursive: true }))

for (const shot of shots) {
  test(shot.name, async ({ page }) => {
    if (shot.viewport) await page.setViewportSize(shot.viewport)
    await page.clock.install({ time: new Date(demoTime) })
    await useSeededRandom(page)
    await useDemoExpiry(page)
    await withoutPhotos(page)
    if (!shot.signedOut) await signIn(page, shot.account)
    await page.goto(shot.path)
    const loaded = shot.signedOut ? texts.auth.login.submit : texts.layout.userMenu
    await expect(page.getByRole('button', { name: loaded })).toBeVisible()
    await settle(page)

    await shot.prepare?.(page)
    await settle(page)
    await page.mouse.move(0, 0)

    writeFileSync(resolve(directory, `${shot.name}.png`), await stableScreenshot(page, shot))
  })
}

import { expect, test, type Page } from '@playwright/test'
import { texts } from '../support/texts'

const serverPaths = /^\/(api|graphql|auth|health)(\/|$)/

async function openControlledByServiceWorker(page: Page) {
  await page.goto('/login')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
}

const cachedPaths = (page: Page) =>
  page.evaluate(async () => {
    const paths: string[] = []
    for (const name of await caches.keys()) {
      for (const request of await (await caches.open(name)).keys()) {
        paths.push(new URL(request.url).pathname)
      }
    }
    return paths
  })

test('the application can be installed', async ({ page }) => {
  await page.goto('/login')
  const manifestUrl = await page.locator('link[rel="manifest"]').getAttribute('href')
  const response = await page.request.get(manifestUrl!)
  const manifest = await response.json()

  expect(response.headers()['content-type']).toContain('application/manifest+json')
  expect(manifest).toMatchObject({ name: 'Athlify', display: 'standalone', start_url: '/' })
  expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  )
  for (const icon of manifest.icons) {
    const image = await page.request.get(icon.src)
    expect(image.headers()['content-type'], icon.src).toBe('image/png')
  }
})

test('the service worker keeps the build files and leaves the server paths alone', async ({ page }) => {
  await openControlledByServiceWorker(page)

  const paths = await cachedPaths(page)
  expect(paths).toContain('/index.html')
  expect(paths.filter((path) => serverPaths.test(path))).toEqual([])

  const health = await page.goto('/health/live')
  expect(await health!.json()).toEqual({ status: 'healthy' })
})

test('without a connection the application still starts and says it is offline', async ({
  page,
  context,
}) => {
  await openControlledByServiceWorker(page)

  await context.setOffline(true)
  await page.reload()

  await expect(page.getByText(texts.pwa.offline, { exact: true })).toBeVisible()

  await context.setOffline(false)
  await expect(page.getByText(texts.pwa.offline, { exact: true })).toBeHidden()
})

import { expect, test, type Page } from '@playwright/test'
import { administrator } from '../support/instance'
import { texts, withValues } from '../support/texts'

const { auth, garage, nav } = texts
const model = 'E2E Foto'

/** A plain picture drawn by the browser, large enough to be resized. */
async function drawPhoto(page: Page, color: string) {
  const dataUrl = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas')
    canvas.width = 3200
    canvas.height = 1800
    const context = canvas.getContext('2d')!
    context.fillStyle = fill
    context.fillRect(0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png')
  }, color)
  return {
    name: 'bike.png',
    mimeType: 'image/png',
    buffer: Buffer.from(dataUrl.split(',')[1], 'base64'),
  }
}

test('a bicycle photo is uploaded and loaded by the browser, also after its cookie expired', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel(auth.login.username, { exact: true }).fill(administrator.username)
  await page.getByLabel(auth.login.password, { exact: true }).fill(administrator.password)
  await page.getByRole('button', { name: auth.login.submit }).click()
  await expect(page).toHaveURL('/dashboard')
  await page.getByRole('link', { name: nav.garage, exact: true }).click()

  const card = page.getByRole('button', {
    name: withValues(garage.card.view, { name: `Canyon ${model}` }),
  })
  const photo = card.locator('img')
  const loadedWidth = () => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)

  await test.step('add a bicycle with a photo', async () => {
    await page.getByRole('button', { name: garage.bicycles.add }).first().click()
    const dialog = page.getByRole('dialog', { name: garage.bicycles.addTitle })
    await dialog.getByLabel(garage.fields.brand).fill('Canyon')
    await dialog.getByLabel(garage.fields.model).fill(model)
    await dialog.locator('input[type="file"]').setInputFiles(await drawPhoto(page, '#c0392b'))
    await dialog.getByRole('button', { name: texts.form.save, exact: true }).click()

    await expect(photo).toHaveAttribute('src', /\/api\/images\//)
    await expect.poll(loadedWidth).toBeGreaterThan(0)
  })

  await test.step('the photo still loads after a reload', async () => {
    await page.reload()

    await expect.poll(loadedWidth).toBeGreaterThan(0)
  })

  await test.step('an expired image cookie is renewed', async () => {
    await page.context().clearCookies({ name: /\.image$/ })
    await page.reload()

    await expect.poll(loadedWidth).toBeGreaterThan(0)
  })
})

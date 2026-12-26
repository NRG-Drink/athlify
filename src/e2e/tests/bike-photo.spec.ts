import { expect, test, type Page } from '@playwright/test'
import { administrator } from '../support/instance'
import { texts, withValues } from '../support/texts'

const { auth, garage, nav, photo: photoTexts, settings } = texts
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

test('photos are cropped, uploaded and loaded by the browser, also after the cookie expired', async ({ page }) => {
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
    const cropper = page.getByRole('dialog', { name: photoTexts.crop.title })
    await expect(cropper.locator('[data-part="handle"]').first()).toBeVisible()
    const picture = await cropper.locator('[data-part="image"]').boundingBox()
    const selected = cropper.locator('[data-part="selection"]')
    await expect.poll(async () => Math.round((await selected.boundingBox())!.width)).toBe(
      Math.round(picture!.width),
    )
    await cropper.getByRole('button', { name: photoTexts.crop.apply }).click()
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

  await test.step('the showroom shows the photo large', async () => {
    await card.click()
    const name = withValues(garage.photo.label, { name: `Canyon ${model}` })
    await page.getByRole('button', { name: withValues(photoTexts.enlarge, { name }) }).click()
    const large = page.getByRole('dialog').getByRole('img', { name })
    await expect
      .poll(() => large.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0)
    const box = (await large.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height)
    await page.getByRole('button', { name: photoTexts.close }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  await test.step('the saved photo can be turned without choosing it again', async () => {
    const shownSource = () => page.getByRole('main').locator('img[src*="/api/images/"]').first().getAttribute('src')
    const before = await shownSource()
    await page
      .getByRole('button', {
        name: withValues(garage.actions.menuNamed, { name: `Canyon ${model}` }),
      })
      .click()
    await page.getByRole('menuitem', { name: garage.actions.edit }).click()
    const form = page.getByRole('dialog', { name: garage.bicycles.editTitle })
    const name = withValues(garage.photo.label, { name: `Canyon ${model}` })
    await form.getByRole('button', { name: withValues(photoTexts.enlarge, { name }) }).click()
    await page.getByRole('button', { name: photoTexts.close }).click()
    await expect(page.getByRole('button', { name: photoTexts.close })).toBeHidden()
    await form.getByRole('button', { name: photoTexts.cropAgain }).click()
    const cropper = page.getByRole('dialog', { name: photoTexts.crop.title })
    const picture = cropper.locator('[data-part="image"]')
    const unturned = (await picture.getAttribute('src'))!
    await cropper.getByRole('button', { name: photoTexts.crop.rotateRight }).click()
    await expect(picture).not.toHaveAttribute('src', unturned)
    await expect(cropper.locator('[data-part="handle"]').first()).toBeVisible()
    await cropper.getByRole('button', { name: photoTexts.crop.apply }).click()
    await expect(cropper).toBeHidden()
    await form.getByRole('button', { name: texts.form.save, exact: true }).click()

    await expect(form).toBeHidden()
    await expect.poll(shownSource).not.toBe(before)
  })

  await test.step('add a profile picture', async () => {
    await page.goto('/settings')
    await page.locator('input[type="file"]').setInputFiles(await drawPhoto(page, '#2980b9'))
    const cropper = page.getByRole('dialog', { name: photoTexts.crop.title })
    await expect(cropper.locator('[data-part="handle"]').first()).toBeVisible()
    const selection = cropper.locator('[data-part="selection"]')
    await selection.focus()
    await page.keyboard.press('ArrowRight')
    await cropper.getByRole('button', { name: photoTexts.crop.apply }).click()

    const avatar = page.getByRole('img', {
      name: withValues(settings.avatar.alt, {
        name: `${administrator.firstName} ${administrator.lastName}`,
      }),
    })
    await expect
      .poll(() => avatar.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0)
    const inHeader = page.getByRole('button', { name: texts.layout.userMenu }).locator('img')
    await expect(inHeader).toBeVisible()
  })
})

import { expect, test } from '@playwright/test'
import { expectAccessible } from '../support/accessibility'
import { administrator, requiredVariable } from '../support/instance'
import { texts } from '../support/texts'

const { login, setup } = texts.auth

test('the first-run setup creates the administrator once', async ({ page }) => {
  const token = requiredVariable('E2E_SETUP_TOKEN')
  const tokenField = page.getByLabel(setup.token.label, { exact: true })
  const submit = page.getByRole('button', { name: setup.submit })

  await test.step('an empty instance leads to the setup', async () => {
    await page.goto('/')
    await expect(page).toHaveURL('/setup')
    await expect(page.getByRole('heading', { name: setup.title })).toBeVisible()
    await expectAccessible(page, 'setup')
  })

  await test.step('a wrong token is refused', async () => {
    await tokenField.fill('wrong-token')
    await page.getByLabel(setup.firstName, { exact: true }).fill(administrator.firstName)
    await page.getByLabel(setup.lastName, { exact: true }).fill(administrator.lastName)
    await page.getByLabel(setup.username, { exact: true }).fill(administrator.username)
    await page.getByLabel(setup.password, { exact: true }).fill(administrator.password)
    await page.getByLabel(setup.confirmation, { exact: true }).fill(administrator.password)
    await submit.click()

    await expect(page.getByText(setup.token.invalid)).toBeVisible()
  })

  await test.step('the token of the log creates the administrator', async () => {
    await tokenField.fill(token)
    await submit.click()

    await expect(page).toHaveURL('/login')
    await expect(page.getByText(login.notice.setupComplete)).toBeVisible()
    await expect(page.getByLabel(login.username, { exact: true })).toHaveValue(
      administrator.username,
    )
    await expectAccessible(page, 'login')
  })

  await test.step('the setup is closed afterwards', async () => {
    await page.goto('/setup')
    await expect(page).toHaveURL('/login')
  })
})

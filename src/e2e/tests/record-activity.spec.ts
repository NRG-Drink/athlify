import { expect, test, type Page } from '@playwright/test'
import { expectAccessible } from '../support/accessibility'
import { administrator } from '../support/instance'
import { texts, withValues } from '../support/texts'

const { activities, auth, form, nav } = texts
const activityName = 'E2E Ausfahrt'

const gridRows = (page: Page) =>
  page.getByRole('region', { name: activities.table.caption }).locator('.ag-row[row-id]')

const gridCell = (page: Page, column: string) => gridRows(page).locator(`[col-id="${column}"]`)

async function expectToast(page: Page, text: string) {
  const toast = page.getByText(text, { exact: true })
  await expect(toast).toBeVisible()
  await expect(toast).toBeHidden({ timeout: 15_000 })
}

const closeNextCellEditor = (page: Page) => page.keyboard.press('Escape')

async function editCell(page: Page, column: string, value: string) {
  const cell = gridCell(page, column)
  await cell.dblclick()
  await cell.locator('input').fill(value)
  await page.keyboard.press('Enter')
  await closeNextCellEditor(page)
  await expectToast(page, activities.edit.success)
}

test('a signed-in user records an activity and edits it', async ({ page }) => {
  await test.step('sign in and open the activities', async () => {
    await page.goto('/login')
    await page.getByLabel(auth.login.username, { exact: true }).fill(administrator.username)
    await page.getByLabel(auth.login.password, { exact: true }).fill(administrator.password)
    await page.getByRole('button', { name: auth.login.submit }).click()
    await expect(page).toHaveURL('/dashboard')

    await page.getByRole('link', { name: nav.activities, exact: true }).click()
    await expect(
      page.getByText(withValues(activities.resultCount_other, { count: 0 }), { exact: true }),
    ).toBeVisible()
    await expectAccessible(page, 'empty activity list')
  })

  const oneActivity = page.getByText(withValues(activities.resultCount_one, { count: 1 }), {
    exact: true,
  })

  await test.step('add an activity', async () => {
    await page.getByRole('button', { name: activities.add.open }).click()

    await expectToast(page, activities.add.success)
    await expect(oneActivity).toBeVisible()
  })

  await test.step('the session and the activity survive a reload', async () => {
    await page.reload()

    await expect(oneActivity).toBeVisible()
    await expect(gridRows(page)).toHaveCount(1)
    await expectAccessible(page, 'activity list with a row')
  })

  await test.step('edit the name and the distance in the table', async () => {
    await editCell(page, 'name', activityName)
    await editCell(page, 'distance', '42,5')

    await page.reload()

    await expect(gridCell(page, 'name')).toHaveText(activityName)
    await expect(gridCell(page, 'distance')).toHaveText(/42[.,]5/)
  })

  await test.step('the calendar shows the saved values', async () => {
    await page.getByRole('button', { name: activities.view.calendar, exact: true }).click()
    await page.getByRole('button', { name: new RegExp(activityName) }).click()
    const dialog = page.getByRole('dialog', { name: activities.calendar.editTitle })

    await expect(dialog.getByLabel(activities.columns.name, { exact: true })).toHaveValue(
      activityName,
    )
    await expect(dialog.getByLabel(activities.columns.distance)).toHaveValue('42.5')
    await expectAccessible(page, 'edit dialog')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('button', { name: form.save })).toBeHidden()
  })
})

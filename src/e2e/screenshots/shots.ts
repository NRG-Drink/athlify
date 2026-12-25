import { expect, type Locator, type Page, type ViewportSize } from '@playwright/test'
import { administrator, texts } from './demo'

export interface Shot {
  /** File name without extension in `help/src/assets/screenshots/`. */
  name: string
  /** Route that is opened after signing in. */
  path: string
  /** Signs in with this account instead of the demo user. */
  account?: { username: string; password: string }
  /** Opens the route as on a first visit, without signing in; the app is then in German. */
  signedOut?: boolean
  /** Size of the window when it differs from the default, for example `phone`. */
  viewport?: ViewportSize
  /** Steps after the route is loaded, such as opening a dialog. */
  prepare?: (page: Page) => Promise<void>
  /** The part to capture; the whole window when not set. */
  crop?: (page: Page) => Locator
  /** A rectangle of the window to capture, where no single element covers the part. */
  clip?: { x: number; y: number; width: number; height: number }
}

/** The window of a common phone. */
export const phone: ViewportSize = { width: 390, height: 844 }

async function collapseFilters(page: Page) {
  await page.getByRole('button', { name: texts.pageControls.title }).click()
}

/** Time for the calendar to scroll by one week. */
const SCROLL_MS = 1000

async function showWeeksWithRides(page: Page) {
  const previous = page.getByRole('button', { name: texts.activities.calendar.previous })
  for (let week = 0; week < 3; week++) {
    await previous.click()
    await page.waitForTimeout(SCROLL_MS)
  }
}

async function openUserMenu(page: Page) {
  await page.getByRole('button', { name: texts.layout.userMenu }).click()
  await expect(page.getByRole('button', { name: texts.auth.logout.label })).toBeVisible()
}

/** The bike of the sample data that is shown in the showroom. */
const DEMO_BIKE = 'Blue Arrow'

async function openShowroom(page: Page) {
  await page.getByRole('button', { name: texts.garage.card.view.replace('{{name}}', DEMO_BIKE) }).click()
  await expect(page).toHaveURL(/showroom/)
}

async function openMaintenanceForm(page: Page) {
  await page.getByRole('button', { name: texts.garage.maintenance.add, exact: true }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

async function openColumns(page: Page) {
  await collapseFilters(page)
  await page.getByRole('button', { name: texts.activities.columnPicker.open, exact: true }).click()
}

async function toggleMetrics(page: Page, topic: string, metrics: string[]) {
  const trigger = page.getByRole('button', { name: new RegExp(`^${topic} \\(\\d\\)$`) })
  await trigger.click()
  const list = page.getByRole('dialog', { name: topic })
  for (const metric of metrics) await list.getByText(metric, { exact: true }).click()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.blur()
}

async function chooseFilters(page: Page, names: string[]) {
  for (const name of names) {
    const filter = page.getByRole('button', { name, exact: true })
    await filter.click()
    await expect(filter).toHaveAttribute('aria-pressed', 'true')
  }
  await collapseFilters(page)
}

async function addFitnessToChart(page: Page) {
  await collapseFilters(page)
  await toggleMetrics(page, texts.dashboard.fitness.title, [ctl, tsb])
  await page.evaluate(() => window.scrollTo(0, 0))
}

/** The chart without the distance that it shows at first; it goes last, because a chart keeps at least one value. */
function trainingChart(filters: string[], metrics: string[]) {
  return async (page: Page) => {
    await chooseFilters(page, filters)
    await toggleMetrics(page, texts.dashboard.fitness.title, metrics)
    await toggleMetrics(page, texts.dashboard.track.title, [texts.dashboard.metrics.distance])
    await page.evaluate(() => window.scrollTo(0, 0))
  }
}

const { ctl, atl, tsb } = texts.dashboard.table

/** The bordered card of a section that can be folded, without the page around it. */
const card = (title: string) => (page: Page) =>
  page
    .locator('[data-scope="collapsible"][data-part="root"]')
    .filter({ has: page.getByText(title, { exact: true }) })
    .locator('xpath=./div')
    .first()

const chartCard = card(texts.dashboard.chart.title)

async function compareWithLastYear(page: Page) {
  const { periods, compareModes } = texts.dashboard.filters
  await chooseFilters(page, [periods.ytd, compareModes.lastYear, texts.dashboard.grouping.month])
}

/** Rows of the help data with the two recordings of the newest ride. */
const SAME_DAY_ROWS = [0, 1]

async function previewMerge(page: Page) {
  const label = texts.activities.merge.select.split('{{date}}')[0]
  for (const row of SAME_DAY_ROWS) await page.getByRole('checkbox', { name: label }).nth(row).click({ force: true })
  await page.getByRole('button', { name: texts.activities.merge.action.replace('{{count}}', '2') }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

async function openPhoneMenu(page: Page) {
  await page.getByRole('button', { name: texts.layout.openMenu }).click()
}

const dialog = (page: Page) => page.getByRole('dialog')

export const shots: Shot[] = [
  { name: 'sign-in', path: '/login', signedOut: true, clip: { x: 360, y: 200, width: 720, height: 500 } },
  { name: 'dashboard', path: '/dashboard', prepare: collapseFilters },
  {
    name: 'user-menu',
    path: '/dashboard',
    prepare: openUserMenu,
    clip: { x: 960, y: 0, width: 480, height: 360 },
  },
  { name: 'dashboard-filters', path: '/dashboard', crop: card(texts.pageControls.title) },
  { name: 'dashboard-fitness', path: '/dashboard', prepare: addFitnessToChart, crop: chartCard },
  {
    name: 'training-tss',
    path: '/dashboard',
    prepare: trainingChart([texts.dashboard.filters.periods.ytd], [`${texts.dashboard.metrics.tss} (${texts.dashboard.table.tss})`]),
    crop: chartCard,
  },
  {
    name: 'training-season',
    path: '/dashboard',
    prepare: trainingChart([texts.dashboard.filters.periods.ytd], [ctl, atl]),
    crop: chartCard,
  },
  {
    name: 'training-race',
    path: '/dashboard',
    prepare: trainingChart([texts.dashboard.grouping.day], [ctl, atl, tsb]),
    crop: chartCard,
  },
  { name: 'dashboard-compare', path: '/dashboard', prepare: compareWithLastYear },
  { name: 'dashboard-phone', path: '/dashboard', viewport: phone },
  { name: 'activities', path: '/activities', prepare: collapseFilters },
  { name: 'activities-filters', path: '/activities' },
  {
    name: 'columns',
    path: '/activities',
    prepare: openColumns,
    clip: { x: 720, y: 240, width: 640, height: 640 },
  },
  { name: 'merge-preview', path: '/activities', prepare: previewMerge, crop: dialog },
  { name: 'activities-phone', path: '/activities', viewport: phone },
  { name: 'menu-phone', path: '/dashboard', viewport: phone, prepare: openPhoneMenu },
  { name: 'activities-calendar', path: '/activities/calendar', prepare: showWeeksWithRides },
  { name: 'garage', path: '/garage' },
  { name: 'garage-showroom', path: '/garage', prepare: openShowroom },
  { name: 'maintenance-form', path: '/garage', prepare: openMaintenanceForm, crop: dialog },
  { name: 'settings', path: '/settings' },
  { name: 'tags-and-types', path: '/settings/tags-and-types' },
  {
    name: 'wahoo-credentials',
    path: '/settings',
    crop: (page) => page.getByRole('region', { name: texts.wahoo.title, exact: true }),
  },
  { name: 'body-stats', path: '/body-stats', prepare: collapseFilters },
  { name: 'events', path: '/events', prepare: collapseFilters },
  { name: 'manage-users', path: '/admin/users', account: administrator, clip: { x: 0, y: 0, width: 1440, height: 420 } },
]

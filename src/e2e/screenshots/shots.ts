import { expect, type Locator, type Page, type ViewportSize } from '@playwright/test'
import { administrator, texts } from './demo'
import { bikePictures } from './pictures'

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

/** The screenshot browser never offers installation, so the offer of Chrome and Edge is imitated. */
async function openUserMenuWithInstall(page: Page) {
  await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt')))
  await openUserMenu(page)
  await expect(page.getByRole('button', { name: texts.pwa.install })).toBeVisible()
}

/** The bike of the sample data that is shown in the showroom. */
const DEMO_BIKE = 'Blue Arrow'

async function openShowroom(page: Page) {
  await page.getByRole('button', { name: texts.garage.card.view.replace('{{name}}', DEMO_BIKE) }).click()
  await expect(page).toHaveURL(/showroom/)
}

async function openLargePhoto(page: Page) {
  await openShowroom(page)
  await page.getByRole('button', { name: new RegExp(`^${texts.photo.enlarge.split('{{name}}')[0]}`) }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

async function openMaintenanceForm(page: Page) {
  await page.getByRole('button', { name: texts.garage.maintenance.add, exact: true }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

async function openColumns(page: Page) {
  await page.getByRole('button', { name: texts.viewBar.columns, exact: true }).click()
}

async function openFilterMenu(page: Page) {
  await page.getByRole('button', { name: texts.viewBar.filter }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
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

async function addFitnessToChart(page: Page) {
  await toggleMetrics(page, texts.dashboard.fitness.title, [dailyLoad, ctl, atl, tsb])
  await toggleMetrics(page, texts.dashboard.track.title, [texts.dashboard.metrics.distance])
  await page.evaluate(() => window.scrollTo(0, 0))
}

/** The chart without the distance that it shows at first; it goes last, because a chart keeps at least one value. */
function trainingChart(metrics: string[]) {
  return async (page: Page) => {
    await toggleMetrics(page, texts.dashboard.fitness.title, metrics)
    await toggleMetrics(page, texts.dashboard.track.title, [texts.dashboard.metrics.distance])
    await page.evaluate(() => window.scrollTo(0, 0))
  }
}

const { ctl, atl, tsb } = texts.dashboard.table
const dailyLoad = `${texts.dashboard.metrics.tss} (${texts.dashboard.table.tss})`

/** The bordered card of a section that can be folded, without the page around it. */
const card = (title: string) => (page: Page) =>
  page
    .locator('[data-scope="collapsible"][data-part="root"]')
    .filter({ has: page.getByText(title, { exact: true }) })
    .locator('xpath=./div')
    .first()

const chartCard = card(texts.dashboard.chart.title)

/** Rows of the help data with the two recordings of the newest ride. */
const SAME_DAY_ROWS = [0, 1]

async function previewMerge(page: Page) {
  const label = texts.activities.merge.select.split('{{date}}')[0]
  for (const row of SAME_DAY_ROWS) await page.getByRole('checkbox', { name: label }).nth(row).click({ force: true })
  await page.getByRole('button', { name: texts.activities.merge.action.replace('{{count}}', '2') }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

/** Opens the dialog behind the button with this name. */
const openDialog = (name: string) => async (page: Page) => {
  await page.getByRole('button', { name, exact: true }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

async function openViewList(page: Page) {
  await page.getByRole('button', { name: new RegExp(texts.savedViews.all, 'i') }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

async function openDisplayMenu(page: Page) {
  await page.getByRole('button', { name: texts.viewBar.display }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

const dialog = (page: Page) => page.getByRole('dialog')

async function editCell(page: Page) {
  await page.locator('[role="gridcell"][col-id="name"]').first().dblclick()
  await expect(page.locator('.ag-cell-inline-editing')).toBeVisible()
}

async function openColumnFilter(page: Page) {
  await page.locator('[role="columnheader"][col-id="name"] .ag-header-cell-filter-button').click()
  await expect(page.locator('.ag-filter')).toBeVisible()
}

/** The last column of the calendar, which a phone reaches by moving sideways. */
async function showWeekSummary(page: Page) {
  await showWeeksWithRides(page)
  await page.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>('main *'))
      if (element.scrollWidth > element.clientWidth) element.scrollLeft = element.scrollWidth
  })
}

const cropDialog = (page: Page) => page.getByRole('dialog', { name: texts.photo.crop.title })

/** Chooses a drawn bike as the file, which opens the crop dialog. */
async function choosePhoto(page: Page) {
  const dataUrl = await page.evaluate(async (svg) => {
    const drawing = new Image()
    drawing.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    await drawing.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 1600
    canvas.height = 1200
    canvas.getContext('2d')!.drawImage(drawing, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png')
  }, bikePictures.Ultimate)
  await page.locator('input[type="file"]').setInputFiles({
    name: 'bike.png',
    mimeType: 'image/png',
    buffer: Buffer.from(dataUrl.split(',')[1], 'base64'),
  })
  await expect(cropDialog(page).locator('[data-part="handle"]').first()).toBeVisible()
}

async function cropNewBikePhoto(page: Page) {
  await page.getByRole('button', { name: texts.garage.bicycles.add }).first().click()
  await choosePhoto(page)
}

async function openBikeForm(page: Page) {
  await openShowroom(page)
  await page.getByRole('button', { name: texts.garage.actions.menuNamed.replace('{{name}}', DEMO_BIKE) }).click()
  await page.getByRole('menuitem', { name: texts.garage.actions.edit }).click()
  await expect(dialog(page)).toBeVisible()
}

/** The form of a bike with a newly cropped photo, shown as it will be saved. */
async function replaceBikePhoto(page: Page) {
  await openBikeForm(page)
  await choosePhoto(page)
  await cropDialog(page).getByRole('button', { name: texts.photo.crop.apply }).click()
  await expect(cropDialog(page)).toBeHidden()
}

/** The tables start with the last 7 days, which hold too few rows of the sample data. */
const SINCE_JANUARY = 'from=2026-01-01'
const ACTIVITIES = `/activities?${SINCE_JANUARY}`

export const shots: Shot[] = [
  { name: 'sign-in', path: '/login', signedOut: true, clip: { x: 360, y: 200, width: 720, height: 500 } },
  { name: 'dashboard', path: '/dashboard' },
  {
    name: 'user-menu',
    path: '/dashboard',
    prepare: openUserMenu,
    clip: { x: 960, y: 0, width: 480, height: 360 },
  },
  {
    name: 'install-app',
    path: '/dashboard',
    prepare: openUserMenuWithInstall,
    clip: { x: 960, y: 0, width: 480, height: 400 },
  },
  { name: 'dashboard-filters', path: '/dashboard', prepare: openFilterMenu, clip: { x: 0, y: 0, width: 1440, height: 640 } },
  { name: 'dashboard-fitness', path: '/dashboard', prepare: addFitnessToChart, crop: chartCard },
  {
    name: 'training-tss',
    path: '/dashboard?period=ytd&group=week',
    prepare: trainingChart([dailyLoad]),
    crop: chartCard,
  },
  {
    name: 'training-season',
    path: '/dashboard?period=ytd&group=week',
    prepare: trainingChart([dailyLoad, ctl, atl]),
    crop: chartCard,
  },
  {
    name: 'training-race',
    path: '/dashboard?period=42d&group=day',
    prepare: trainingChart([dailyLoad, ctl, atl, tsb]),
    crop: chartCard,
  },
  { name: 'dashboard-compare', path: '/dashboard?period=ytd&group=month&compare=lastYear' },
  { name: 'activities', path: ACTIVITIES },
  { name: 'cell-edit', path: ACTIVITIES, prepare: editCell, clip: { x: 80, y: 120, width: 1280, height: 420 } },
  { name: 'column-filter', path: ACTIVITIES, prepare: openColumnFilter, clip: { x: 80, y: 120, width: 1280, height: 520 } },
  {
    name: 'columns',
    path: ACTIVITIES,
    prepare: openColumns,
    clip: { x: 720, y: 120, width: 640, height: 640 },
  },
  { name: 'merge-preview', path: ACTIVITIES, prepare: previewMerge, crop: dialog },
  { name: 'activities-calendar', path: '/activities/calendar', prepare: showWeeksWithRides },
  { name: 'garage', path: '/garage' },
  { name: 'garage-showroom', path: '/garage', prepare: openShowroom },
  { name: 'maintenance-form', path: '/garage', prepare: openMaintenanceForm, crop: dialog },
  { name: 'photo-large', path: '/garage', prepare: openLargePhoto },
  { name: 'photo-crop', path: '/garage', prepare: cropNewBikePhoto, crop: cropDialog },
  { name: 'photo-form', path: '/garage', prepare: replaceBikePhoto, crop: dialog },
  { name: 'photo-crop-profile', path: '/settings', prepare: choosePhoto, crop: cropDialog },
  { name: 'settings', path: '/settings', viewport: { width: 1440, height: 1500 } },
  { name: 'tags-and-types', path: '/settings/tags-and-types' },
  {
    name: 'wahoo-credentials',
    path: '/settings',
    crop: (page) => page.getByRole('region', { name: texts.wahoo.title, exact: true }),
  },
  { name: 'body-stats', path: '/body-stats?tableFrom=2026-01-01' },
  { name: 'events', path: `/events?${SINCE_JANUARY}`, clip: { x: 0, y: 0, width: 1440, height: 560 } },
  { name: 'manage-users', path: '/admin/users', account: administrator, clip: { x: 0, y: 0, width: 1440, height: 420 } },
  { name: 'maintenance-list', path: '/garage', crop: (page) => page.getByLabel(texts.garage.maintenance.listLabel) },
  { name: 'activity-form', path: ACTIVITIES, prepare: openDialog(texts.activities.add.open), crop: dialog },
  {
    name: 'measurement-form',
    path: '/body-stats?tableFrom=2026-01-01',
    prepare: openDialog(texts.bodyStats.add.open),
    crop: dialog,
  },
  { name: 'event-form', path: `/events?${SINCE_JANUARY}`, prepare: openDialog(texts.events.add.open), crop: dialog },
  {
    name: 'user-form',
    path: '/admin/users',
    account: administrator,
    prepare: openDialog(texts.adminUsers.create.open),
    crop: dialog,
  },
  {
    name: 'saved-views',
    path: '/dashboard',
    viewport: { width: 1440, height: 1100 },
    prepare: openViewList,
    clip: { x: 0, y: 0, width: 1440, height: 720 },
  },
  { name: 'dashboard-display', path: '/dashboard', prepare: openDisplayMenu, clip: { x: 0, y: 0, width: 1440, height: 720 } },
  { name: 'calendar-phone', path: '/activities/calendar', viewport: phone, prepare: showWeekSummary },
]

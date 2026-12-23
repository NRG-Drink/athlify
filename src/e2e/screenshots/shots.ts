import { expect, type Locator, type Page, type ViewportSize } from '@playwright/test'
import { texts } from './demo'

export interface Shot {
  /** File name without extension in `help/src/assets/screenshots/`. */
  name: string
  /** Route that is opened after signing in. */
  path: string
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

async function openUserMenu(page: Page) {
  await page.getByRole('button', { name: texts.layout.userMenu }).click()
  await expect(page.getByRole('button', { name: texts.auth.logout.label })).toBeVisible()
}

async function signOut(page: Page) {
  await openUserMenu(page)
  await page.getByRole('button', { name: texts.auth.logout.label }).click()
  await expect(page.getByRole('button', { name: texts.auth.login.submit })).toBeVisible()
}

export const shots: Shot[] = [
  { name: 'sign-in', path: '/dashboard', prepare: signOut },
  { name: 'dashboard', path: '/dashboard', prepare: collapseFilters },
  {
    name: 'user-menu',
    path: '/dashboard',
    prepare: openUserMenu,
    clip: { x: 960, y: 0, width: 480, height: 320 },
  },
]

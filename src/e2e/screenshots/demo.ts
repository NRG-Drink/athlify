import english from '../../frontend/athlify/src/i18n/locales/en.json'
import german from '../../frontend/athlify/src/i18n/locales/de.json'

/** Creates the demo user and signs in for the pages only an administrator can open. */
export const administrator = {
  firstName: 'Ada',
  lastName: 'Admin',
  username: 'admin',
  password: 'Demo-Screenshot-Password-1',
  language: 'EN',
}

/** The fictional person of the screenshots, a normal user as most readers of the help are. */
export const demoUser = {
  firstName: 'Alex',
  lastName: 'Sample',
  username: 'alex',
  password: 'Demo-Screenshot-Password-1',
  language: 'EN',
}

/** Where the browser clock starts; `scripts/screenshots.ps1` seeds the data up to the same day. */
export const demoTime = '2026-06-15T12:00:00+02:00'

/** The English interface texts of the signed-in application. */
export const texts = english.translation

/** The sign-in page is German until an account is loaded. */
export const signInTexts = german.translation.auth.login

import { expect, test } from '@playwright/test'
import { findViolations } from '../support/accessibility'

const twoUnnamedButtons = `<!doctype html>
<html lang="de">
  <head><title>Gate</title><style>button { width: 3rem; height: 3rem }</style></head>
  <body><main><h1>Gate</h1><button id="first"></button><button id="second"></button></main></body>
</html>`

test('the accessibility check reports each element that fails', async ({ page }) => {
  await page.setContent(twoUnnamedButtons)

  const findings = await findViolations(page, [])

  expect(findings.map(({ rule, target }) => [rule, target])).toEqual([
    ['button-name', '#first'],
    ['button-name', '#second'],
  ])
})

test('a known finding hides only its own element', async ({ page }) => {
  await page.setContent(twoUnnamedButtons)

  const findings = await findViolations(page, [
    { rule: 'button-name', target: '#first', issue: 174, reason: 'Proves the matching' },
  ])

  expect(findings.map(({ target }) => target)).toEqual(['#second'])
})

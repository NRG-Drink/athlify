import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { knownViolations, type KnownViolation } from './knownViolations'

const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const blockingImpacts = new Set(['serious', 'critical'])
const withoutTransitions = '*, *::before, *::after { transition: none !important; animation: none !important }'

export async function findViolations(
  page: Page,
  known: readonly KnownViolation[] = knownViolations,
) {
  const { violations } = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  return violations
    .filter((violation) => blockingImpacts.has(violation.impact ?? ''))
    .flatMap((violation) =>
      violation.nodes.map((node) => ({
        rule: violation.id,
        target: node.target.join(' '),
        detail: node.failureSummary,
        help: violation.helpUrl,
      })),
    )
    .filter(
      (finding) =>
        !known.some(({ rule, target }) => rule === finding.rule && finding.target.includes(target)),
    )
}

export async function expectAccessible(page: Page, state: string) {
  const transitionsOff = await page.addStyleTag({ content: withoutTransitions })
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme })
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
    expect.soft(await findViolations(page), `${state}, ${colorScheme}`).toEqual([])
  }
  await transitionsOff.evaluate((style) => style.parentNode?.removeChild(style))
}

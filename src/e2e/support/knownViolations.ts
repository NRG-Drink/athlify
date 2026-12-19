export interface KnownViolation {
  /** The axe rule id. */
  rule: string
  /** A part of the selector of the affected element. */
  target: string
  /** The follow-up issue that tracks the fix. */
  issue: number
  /** Why it is not fixed yet. */
  reason: string
}

/** Findings that do not fail a run. Each one names the element and the issue that will fix it. */
export const knownViolations: readonly KnownViolation[] = []

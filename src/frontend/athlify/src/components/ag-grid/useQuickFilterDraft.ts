import { useCallback, useEffect, useRef, useState } from 'react'

/** The text typed into the quick filter that the URL does not show yet. */
type QuickFilterDraft = {
  /** The text shown in the input. */
  value: string
  /** The URL value the draft was typed over. */
  basedOn: string
  /** Values already written to the URL, oldest first, that the router has not applied yet. */
  pending: string[]
}

const quickFilterDelayMs = 250

function followUrl(draft: QuickFilterDraft, urlValue: string): QuickFilterDraft | null {
  const appliedIndex = draft.pending.indexOf(urlValue)
  if (appliedIndex < 0) return null

  const pending = draft.pending.slice(appliedIndex + 1)
  if (pending.length === 0 && draft.value === urlValue) return null
  return { value: draft.value, basedOn: urlValue, pending }
}

/**
 * `flush` receives the typed text that was not committed yet when the page is left, so that the
 * 250 ms delay cannot lose it.
 */
export function useQuickFilterDraft(
  urlValue: string,
  commit: (value: string) => void,
  flush?: (value: string) => void,
) {
  const [storedDraft, setDraft] = useState<QuickFilterDraft | null>(null)

  let draft = storedDraft
  if (draft && draft.basedOn !== urlValue) {
    draft = followUrl(draft, urlValue)
    setDraft(draft)
  }

  const quickFilter = draft?.value ?? urlValue
  const latestWrite = draft?.pending.at(-1) ?? urlValue
  const valueToCommit = draft && draft.value !== latestWrite ? draft.value : null

  const unsent = useRef<string | null>(null)
  const flushRef = useRef(flush)
  useEffect(() => {
    unsent.current = valueToCommit
    flushRef.current = flush
  })
  useEffect(
    () => () => {
      if (unsent.current !== null) flushRef.current?.(unsent.current)
    },
    [],
  )

  useEffect(() => {
    if (valueToCommit === null) return
    const timeout = window.setTimeout(() => {
      commit(valueToCommit)
      setDraft((current) =>
        current && current.value === valueToCommit
          ? { ...current, pending: [...current.pending, valueToCommit] }
          : current,
      )
    }, quickFilterDelayMs)
    return () => window.clearTimeout(timeout)
  }, [commit, valueToCommit])

  const onQuickFilterChange = useCallback(
    (value: string) =>
      setDraft((current) => ({
        value,
        basedOn: current?.basedOn ?? urlValue,
        pending: current?.pending ?? [],
      })),
    [urlValue],
  )

  const showWrittenValue = useCallback(
    (value: string) =>
      setDraft(value === urlValue ? null : { value, basedOn: urlValue, pending: [value] }),
    [urlValue],
  )

  return { quickFilter, onQuickFilterChange, showWrittenValue }
}

import { useCallback, useState } from 'react'
import { graphql, useMutation } from 'react-relay'
import { useWahooHandlers } from './useWahooHandlers'
import type {
  useWahooSyncImportMutation,
  WahooRideDecisionInput,
} from './__generated__/useWahooSyncImportMutation.graphql'
import type { useWahooSyncPreviewMutation } from './__generated__/useWahooSyncPreviewMutation.graphql'

/** Longer than the server's execution timeout: a first synchronization reads the whole history. */
const syncRequest = { metadata: { timeoutMs: 125_000 } }

const previewMutation = graphql`
  mutation useWahooSyncPreviewMutation {
    previewWahooSync {
      newRideCount
      newRideDistance
      skippedCount
      duplicates {
        preselected
        ride {
          wahooWorkoutId
          date
          type {
            id
            name
          }
          time
          distance
          name
        }
        match {
          activityId
          date
          time
          distance
        }
      }
    }
  }
`

const importMutation = graphql`
  mutation useWahooSyncImportMutation($decisions: [WahooRideDecisionInput!]!) {
    importWahooSync(decisions: $decisions) {
      importedCount
      importedDistance
      linkedCount
      waitingCount
      skippedCount
      staleCount
      singleRide {
        date
        name
        distance
        time
        elevationGain
      }
    }
  }
`

export type WahooPreview = useWahooSyncPreviewMutation['response']['previewWahooSync']
export type WahooImportResult = useWahooSyncImportMutation['response']['importWahooSync']

/** The preview and import of a synchronization, with the i18n key of the latest failure. */
export function useWahooSync() {
  const [commitPreview] = useMutation<useWahooSyncPreviewMutation>(previewMutation)
  const [commitImport, isImporting] = useMutation<useWahooSyncImportMutation>(importMutation)
  const [preview, setPreview] = useState<WahooPreview | null>(null)
  const [result, setResult] = useState<WahooImportResult | null>(null)
  const { errorKey, handlers } = useWahooHandlers()

  const load = useCallback(() => {
    const config = {
      variables: {},
      cacheConfig: syncRequest,
      ...handlers<useWahooSyncPreviewMutation['response']>(({ previewWahooSync }) =>
        setPreview(previewWahooSync),
      ),
    }
    return commitPreview(config)
  }, [commitPreview, handlers])

  const confirm = (decisions: WahooRideDecisionInput[]) => {
    const config = {
      variables: { decisions },
      cacheConfig: syncRequest,
      ...handlers<useWahooSyncImportMutation['response']>(({ importWahooSync }) =>
        setResult(importWahooSync),
      ),
    }
    return commitImport(config)
  }

  return { preview, result, errorKey, load, confirm, isImporting }
}

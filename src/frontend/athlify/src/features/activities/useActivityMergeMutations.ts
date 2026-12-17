import { useTranslation } from 'react-i18next'
import { graphql, useMutation } from 'react-relay'
import { toaster } from '../../components/ui/toaster'
import type { useActivityMergeMutationsAddMutation } from './__generated__/useActivityMergeMutationsAddMutation.graphql'
import type { useActivityMergeMutationsMergeMutation } from './__generated__/useActivityMergeMutationsMergeMutation.graphql'
import type { useActivityMergeMutationsResetMutation } from './__generated__/useActivityMergeMutationsResetMutation.graphql'
import type { useActivityMergeMutationsRemoveMutation } from './__generated__/useActivityMergeMutationsRemoveMutation.graphql'
import type { useActivityMergeMutationsSplitMutation } from './__generated__/useActivityMergeMutationsSplitMutation.graphql'

const mergeMutation = graphql`
  mutation useActivityMergeMutationsMergeMutation($activityIds: [ID!]!) {
    mergeActivities(activityIds: $activityIds) {
      id
    }
  }
`

const addMutation = graphql`
  mutation useActivityMergeMutationsAddMutation($mergeId: ID!, $activityIds: [ID!]!) {
    addActivitiesToMerge(mergeId: $mergeId, activityIds: $activityIds) {
      id
    }
  }
`

const removeMutation = graphql`
  mutation useActivityMergeMutationsRemoveMutation($mergeId: ID!, $activityId: ID!) {
    removeActivityFromMerge(mergeId: $mergeId, activityId: $activityId) {
      id
    }
  }
`

const resetMutation = graphql`
  mutation useActivityMergeMutationsResetMutation($id: ID!) {
    resetMergedActivity(id: $id) {
      id
      date
      time
      elapsedTime
      distance
      averageSpeed
      elevationGain
      tss
      heartRateMin
      heartRateMax
      heartRateAverage
    }
  }
`

const splitMutation = graphql`
  mutation useActivityMergeMutationsSplitMutation($id: ID!) {
    splitActivity(id: $id)
  }
`

interface Callbacks {
  /** Called once the server confirmed the change; the caller reloads its rows. */
  onSuccess: () => void
  onFailure?: () => void
}

/**
 * Merge, add to, remove from and split for merged activities. The merged activity is an ordinary row,
 * so the caller reloads its rows after every change. The user gets a toast for every outcome.
 */
export function useActivityMergeMutations() {
  const { t } = useTranslation()
  const [commitMerge, isMerging] =
    useMutation<useActivityMergeMutationsMergeMutation>(mergeMutation)
  const [commitAdd, isAdding] = useMutation<useActivityMergeMutationsAddMutation>(addMutation)
  const [commitRemove, isRemoving] =
    useMutation<useActivityMergeMutationsRemoveMutation>(removeMutation)
  const [commitReset, isResetting] =
    useMutation<useActivityMergeMutationsResetMutation>(resetMutation)
  const [commitSplit, isSplitting] =
    useMutation<useActivityMergeMutationsSplitMutation>(splitMutation)

  const done = (successKey: string, { onSuccess }: Callbacks) => {
    toaster.create({ type: 'success', title: t(successKey) })
    onSuccess()
  }

  const failed = (failureKey: string, onFailure?: () => void) => {
    toaster.create({ type: 'error', title: t(failureKey) })
    onFailure?.()
  }

  const merge = (activityIds: string[], callbacks: Callbacks) =>
    commitMerge({
      variables: { activityIds },
      onCompleted: (_response, errors) =>
        errors?.length
          ? failed('activities.merge.errors.createFailed', callbacks.onFailure)
          : done('activities.merge.create.success', callbacks),
      onError: () => failed('activities.merge.errors.createFailed', callbacks.onFailure),
    })

  const add = (mergeId: string, activityIds: string[], callbacks: Callbacks) =>
    commitAdd({
      variables: { mergeId, activityIds },
      onCompleted: (_response, errors) =>
        errors?.length
          ? failed('activities.merge.errors.saveFailed', callbacks.onFailure)
          : done('activities.merge.detail.added', callbacks),
      onError: () => failed('activities.merge.errors.saveFailed', callbacks.onFailure),
    })

  /** `onSuccess` gets whether the merge still exists; it is split when fewer than two originals remain. */
  const remove = (
    mergeId: string,
    activityId: string,
    { onSuccess, onFailure }: Omit<Callbacks, 'onSuccess'> & { onSuccess: (kept: boolean) => void },
  ) =>
    commitRemove({
      variables: { mergeId, activityId },
      onCompleted: (response, errors) => {
        if (errors?.length) return failed('activities.merge.errors.saveFailed', onFailure)
        const kept = Boolean(response.removeActivityFromMerge)
        done(kept ? 'activities.merge.detail.removed' : 'activities.merge.detail.split', {
          onSuccess: () => onSuccess(kept),
        })
      },
      onError: () => failed('activities.merge.errors.saveFailed', onFailure),
    })

  const reset = (id: string, callbacks: Callbacks) =>
    commitReset({
      variables: { id },
      onCompleted: (_response, errors) =>
        errors?.length
          ? failed('activities.merge.errors.saveFailed', callbacks.onFailure)
          : done('activities.merge.reset.success', callbacks),
      onError: () => failed('activities.merge.errors.saveFailed', callbacks.onFailure),
    })

  const split = (id: string, callbacks: Callbacks) =>
    commitSplit({
      variables: { id },
      onCompleted: (_response, errors) =>
        errors?.length
          ? failed('activities.merge.errors.saveFailed', callbacks.onFailure)
          : done('activities.merge.detail.split', callbacks),
      onError: () => failed('activities.merge.errors.saveFailed', callbacks.onFailure),
    })

  return {
    merge,
    add,
    remove,
    reset,
    split,
    isMerging,
    isSaving: isAdding || isRemoving || isResetting || isSplitting,
  }
}

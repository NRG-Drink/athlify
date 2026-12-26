import { useCallback } from 'react'
import { graphql, useMutation } from 'react-relay'
import { useTranslation } from 'react-i18next'
import { toaster } from '../components/ui/toaster'
import { insertNodeByName } from '../relay/insertNodeByName'
import type { useCreateActivityTypeMutation } from './__generated__/useCreateActivityTypeMutation.graphql'

const createActivityTypeMutation = graphql`
  mutation useCreateActivityTypeMutation($input: ActivityTypeInput!) {
    createActivityType(activityType: $input) {
      id
      name
      color
    }
  }
`

/**
 * Creates an activity type from the grid and adds it to the types the page loaded
 * (`typesId` is that list's `__id`).
 */
export function useCreateActivityType(typesId: string | undefined) {
  const { t } = useTranslation()
  const [commit, isCreating] = useMutation<useCreateActivityTypeMutation>(
    createActivityTypeMutation,
  )

  const fail = useCallback(() => {
    toaster.create({ type: 'error', title: t('activityTypes.createFailed') })
  }, [t])

  const createType = useCallback(
    (name: string, onCreated: (id: string) => void) =>
      commit({
        variables: { input: { name } },
        updater: (store, data) => insertNodeByName(store, typesId, data?.createActivityType?.id),
        onCompleted: (response, errors) => {
          if (errors?.length || !response.createActivityType) {
            fail()
            return
          }
          toaster.create({
            type: 'success',
            title: t('activityTypes.created', { name: response.createActivityType.name }),
          })
          onCreated(response.createActivityType.id)
        },
        onError: fail,
      }),
    [commit, t, typesId, fail],
  )

  return { createType, isCreating }
}

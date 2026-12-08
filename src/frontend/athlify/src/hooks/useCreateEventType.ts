import { useCallback } from 'react'
import { graphql, useMutation } from 'react-relay'
import { useTranslation } from 'react-i18next'
import { toaster } from '../components/ui/toaster'
import { insertNodeByName } from '../relay/insertNodeByName'
import type { useCreateEventTypeMutation } from './__generated__/useCreateEventTypeMutation.graphql'

const createEventTypeMutation = graphql`
  mutation useCreateEventTypeMutation($input: EventTypeInput!) {
    createEventType(eventType: $input) {
      id
      name
      color
    }
  }
`

/**
 * Creates an Event type from the grid and adds it to the types the page loaded
 * (`typesId` is that list's `__id`).
 */
export function useCreateEventType(typesId: string | undefined) {
  const { t } = useTranslation()
  const [commit, isCreating] = useMutation<useCreateEventTypeMutation>(createEventTypeMutation)

  const fail = useCallback(() => {
    toaster.create({ type: 'error', title: t('activityTypes.createFailed') })
  }, [t])

  const createType = useCallback(
    (name: string, onCreated: (id: string) => void) =>
      commit({
        variables: { input: { name } },
        updater: (store, data) => insertNodeByName(store, typesId, data?.createEventType?.id),
        onCompleted: (response, errors) => {
          if (errors?.length || !response.createEventType) {
            fail()
            return
          }
          toaster.create({
            type: 'success',
            title: t('activityTypes.created', { name: response.createEventType.name }),
          })
          onCreated(response.createEventType.id)
        },
        onError: fail,
      }),
    [commit, t, typesId, fail],
  )

  return { createType, isCreating }
}

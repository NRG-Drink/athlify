import { useCallback } from 'react'
import { graphql, useMutation } from 'react-relay'
import { useTranslation } from 'react-i18next'
import { toaster } from '../components/ui/toaster'
import { insertNodeByName } from '../relay/insertNodeByName'
import type { useCreateTagMutation } from './__generated__/useCreateTagMutation.graphql'

const createTagMutation = graphql`
  mutation useCreateTagMutation($input: TagInput!) {
    createTag(tag: $input) {
      id
      name
      color
    }
  }
`

/**
 * Creates a tag from a form and adds it to the tags the page loaded (`tagsId` is that list's
 * `__id`), so the form and the filters offer it at once.
 */
export function useCreateTag(tagsId: string | undefined) {
  const { t } = useTranslation()
  const [commit, isCreating] = useMutation<useCreateTagMutation>(createTagMutation)

  const fail = useCallback(() => {
    toaster.create({ type: 'error', title: t('tags.createFailed') })
  }, [t])

  // Stable, so the form's memoized tag chips do not render again with every parent render.
  const createTag = useCallback(
    (name: string, onCreated: (id: string) => void) =>
      commit({
        variables: { input: { name } },
        updater: (store, data) => insertNodeByName(store, tagsId, data?.createTag?.id),
        onCompleted: (response, errors) => {
          if (errors?.length || !response.createTag) {
            fail()
            return
          }
          toaster.create({
            type: 'success',
            title: t('tags.created', { name: response.createTag.name }),
          })
          onCreated(response.createTag.id)
        },
        onError: fail,
      }),
    [commit, t, tagsId, fail],
  )

  return { createTag, isCreating }
}

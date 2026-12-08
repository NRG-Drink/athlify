import { useTranslation } from 'react-i18next'
import { graphql, useMutation } from 'react-relay'
import type { PayloadError } from 'relay-runtime'
import { toaster } from '../../../components/ui/toaster'
import type { TagColor } from '../../../lib/tagColors'
import type { useTagsAndTypesMutationsCreateTagMutation } from './__generated__/useTagsAndTypesMutationsCreateTagMutation.graphql'
import type { useTagsAndTypesMutationsCreateTypeMutation } from './__generated__/useTagsAndTypesMutationsCreateTypeMutation.graphql'
import type { useTagsAndTypesMutationsDeleteTagMutation } from './__generated__/useTagsAndTypesMutationsDeleteTagMutation.graphql'
import type { useTagsAndTypesMutationsDeleteTypeMutation } from './__generated__/useTagsAndTypesMutationsDeleteTypeMutation.graphql'
import type { useTagsAndTypesMutationsRestoreMutation } from './__generated__/useTagsAndTypesMutationsRestoreMutation.graphql'
import type { useTagsAndTypesMutationsUpdateTagMutation } from './__generated__/useTagsAndTypesMutationsUpdateTagMutation.graphql'
import type { useTagsAndTypesMutationsUpdateTypeMutation } from './__generated__/useTagsAndTypesMutationsUpdateTypeMutation.graphql'

const createTag = graphql`
  mutation useTagsAndTypesMutationsCreateTagMutation($input: TagInput!) {
    createTag(tag: $input) {
      id
    }
  }
`
const updateTag = graphql`
  mutation useTagsAndTypesMutationsUpdateTagMutation($id: ID!, $input: TagInput!) {
    updateTag(id: $id, tag: $input) {
      id
      name
      color
    }
  }
`
const deleteTag = graphql`
  mutation useTagsAndTypesMutationsDeleteTagMutation($id: ID!) {
    deleteTag(id: $id)
  }
`
const createType = graphql`
  mutation useTagsAndTypesMutationsCreateTypeMutation($input: ActivityTypeInput!) {
    createActivityType(activityType: $input) {
      id
    }
  }
`
const updateType = graphql`
  mutation useTagsAndTypesMutationsUpdateTypeMutation($id: ID!, $input: ActivityTypeInput!) {
    updateActivityType(id: $id, activityType: $input) {
      id
      name
    }
  }
`
const deleteType = graphql`
  mutation useTagsAndTypesMutationsDeleteTypeMutation($id: ID!) {
    deleteActivityType(id: $id)
  }
`
const restore = graphql`
  mutation useTagsAndTypesMutationsRestoreMutation {
    restoreInitialTagsAndTypes
  }
`

const isNameTaken = (errors: readonly PayloadError[] | null | undefined) =>
  errors?.some(
    (error) => (error as { extensions?: { rule?: string } }).extensions?.rule === 'NAME_TAKEN',
  ) ?? false

/** The changes of the management page; every one reloads the lists once it has finished. */
export function useTagsAndTypesMutations(reload: () => void) {
  const { t } = useTranslation()
  const [commitCreateTag, creatingTag] =
    useMutation<useTagsAndTypesMutationsCreateTagMutation>(createTag)
  const [commitUpdateTag, updatingTag] =
    useMutation<useTagsAndTypesMutationsUpdateTagMutation>(updateTag)
  const [commitDeleteTag, deletingTag] =
    useMutation<useTagsAndTypesMutationsDeleteTagMutation>(deleteTag)
  const [commitCreateType, creatingType] =
    useMutation<useTagsAndTypesMutationsCreateTypeMutation>(createType)
  const [commitUpdateType, updatingType] =
    useMutation<useTagsAndTypesMutationsUpdateTypeMutation>(updateType)
  const [commitDeleteType, deletingType] =
    useMutation<useTagsAndTypesMutationsDeleteTypeMutation>(deleteType)
  const [commitRestore, restoring] = useMutation<useTagsAndTypesMutationsRestoreMutation>(restore)

  const handlers = (onSuccess?: () => void) => {
    const fail = (errors?: readonly PayloadError[] | null) =>
      toaster.create({
        type: 'error',
        title: t(isNameTaken(errors) ? 'tagsAndTypes.nameTaken' : 'tagsAndTypes.saveFailed'),
      })
    return {
      onCompleted: (_: unknown, errors: readonly PayloadError[] | null | undefined) => {
        if (errors?.length) fail(errors)
        else onSuccess?.()
        reload()
      },
      onError: (error: Error) => {
        fail((error as { source?: { errors?: PayloadError[] } }).source?.errors)
        reload()
      },
    }
  }

  return {
    busy: [
      creatingTag,
      updatingTag,
      deletingTag,
      creatingType,
      updatingType,
      deletingType,
      restoring,
    ].some(Boolean),
    createTag: (name: string, onSuccess: () => void) =>
      commitCreateTag({ variables: { input: { name } }, ...handlers(onSuccess) }),
    updateTag: (id: string, name: string, color: TagColor | null, onSuccess?: () => void) =>
      commitUpdateTag({ variables: { id, input: { name, color } }, ...handlers(onSuccess) }),
    deleteTag: (id: string, onSuccess?: () => void) =>
      commitDeleteTag({ variables: { id }, ...handlers(onSuccess) }),
    createType: (name: string, onSuccess: () => void) =>
      commitCreateType({ variables: { input: { name } }, ...handlers(onSuccess) }),
    renameType: (id: string, name: string, onSuccess: () => void) =>
      commitUpdateType({ variables: { id, input: { name } }, ...handlers(onSuccess) }),
    deleteType: (id: string, onSuccess?: () => void) =>
      commitDeleteType({ variables: { id }, ...handlers(onSuccess) }),
    restore: () =>
      commitRestore({
        variables: {},
        ...handlers(() =>
          toaster.create({ type: 'success', title: t('tagsAndTypes.restored') }),
        ),
      }),
  }
}

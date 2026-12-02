import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchQuery, graphql, useMutation, useRelayEnvironment } from 'react-relay'
import type { SavedViewScope, useSavedViewsQuery } from './__generated__/useSavedViewsQuery.graphql'
import type { useSavedViewsSaveMutation } from './__generated__/useSavedViewsSaveMutation.graphql'
import type { useSavedViewsDeleteMutation } from './__generated__/useSavedViewsDeleteMutation.graphql'

export type { SavedViewScope }

const savedViewsQuery = graphql`
  query useSavedViewsQuery($scope: SavedViewScope!) {
    savedViews(scope: $scope) {
      id
      name
      version
      data
    }
  }
`

const saveSavedViewMutation = graphql`
  mutation useSavedViewsSaveMutation($input: SavedViewInput!) {
    saveSavedView(savedView: $input) {
      id
      name
      version
      data
    }
  }
`

const deleteSavedViewMutation = graphql`
  mutation useSavedViewsDeleteMutation($id: ID!) {
    deleteSavedView(id: $id)
  }
`

/** Longest name of a saved view; the server enforces the same limit. */
export const maxSavedViewNameLength = 80

/** How many views a page keeps at most; the server enforces the same limit. */
export const maxSavedViewsPerScope = 100

/** Turns the payload of one page's saved views into its view type and back. */
export interface SavedViewCodec<TView> {
  /** Version of the payload format this page writes; entries with another version are skipped. */
  version: number
  /** The view of a stored payload, or `null` when the payload is not usable. */
  parse: (data: unknown) => TView | null
  serialize: (view: TView) => Record<string, unknown>
}

/** A saved view as the page uses it: the parsed payload plus its server id and name. */
export type StoredSavedView<TView> = TView & { id: string; name: string }

export type SavedViewsStatus = 'loading' | 'ready' | 'error'

/** What went wrong with the last change; `limit` means the page already holds the most views. */
export type SavedViewsChangeError = 'save' | 'delete' | 'limit' | null

export interface SavedViews<TView> {
  status: SavedViewsStatus
  items: StoredSavedView<TView>[]
  isSaving: boolean
  changeError: SavedViewsChangeError
  retry: () => void
  /** Stores a view under the name; resolves to its id, or `null` when it was not stored. */
  save: (name: string, view: TView) => Promise<string | null>
  /** Removes a view; resolves to whether it was removed. */
  remove: (id: string) => Promise<boolean>
}

/** The saved-view controls a page hands to its toolbar. */
export interface SavedViewControls<TItem extends { id: string; name: string }> {
  items: TItem[]
  /** Id of the view that matches the current state, or an empty string. */
  selectedId: string
  status: SavedViewsStatus
  isSaving: boolean
  changeError: SavedViewsChangeError
  canSave: boolean
  onApply: (id: string) => void
  /** Saves the current state under the name; resolves to whether it was saved. */
  onSave: (name: string) => Promise<boolean>
  /** Deletes the selected view; resolves to whether it was deleted. */
  onDelete: () => Promise<boolean>
  onRetry: () => void
}

type ServerView = { id: string; name: string; version: number; data: unknown }

type ErrorWithExtensions = { extensions?: Record<string, unknown> | null }

function hasRule(errors: readonly unknown[], rule: string) {
  return errors.some((error) => (error as ErrorWithExtensions).extensions?.rule === rule)
}

function relayErrorsOf(error: Error) {
  const source = (error as { source?: { errors?: ErrorWithExtensions[] } }).source
  return source?.errors ?? []
}

/**
 * The saved views of one page, kept per user on the server. They load without suspending, so the
 * page works while they load or when loading fails. `codec` must not change.
 */
export function useSavedViews<TView>(
  scope: SavedViewScope,
  codec: SavedViewCodec<TView>,
): SavedViews<TView> {
  const environment = useRelayEnvironment()
  const [loadKey, setLoadKey] = useState(0)
  const [loaded, setLoaded] = useState<{
    key: number
    status: 'ready' | 'error'
    views: ServerView[]
  } | null>(null)
  const [changeError, setChangeError] = useState<SavedViewsChangeError>(null)
  const [commitSave, isSaving] = useMutation<useSavedViewsSaveMutation>(saveSavedViewMutation)
  const [commitDelete, isDeleting] =
    useMutation<useSavedViewsDeleteMutation>(deleteSavedViewMutation)

  useEffect(() => {
    let cancelled = false
    fetchQuery<useSavedViewsQuery>(
      environment,
      savedViewsQuery,
      { scope },
      { fetchPolicy: 'network-only' },
    )
      .toPromise()
      .then(
        (response) => {
          if (cancelled) return
          setLoaded({ key: loadKey, status: 'ready', views: [...(response?.savedViews ?? [])] })
        },
        (error: unknown) => {
          console.error(`Could not load the saved views of ${scope}.`, error)
          if (cancelled) return
          setLoaded({ key: loadKey, status: 'error', views: [] })
        },
      )
    return () => {
      cancelled = true
    }
  }, [environment, loadKey, scope])

  const status: SavedViewsStatus = loaded?.key === loadKey ? loaded.status : 'loading'

  const items = useMemo(
    () =>
      (status === 'ready' ? (loaded?.views ?? []) : []).flatMap(
        (view): StoredSavedView<TView>[] => {
          if (view.version !== codec.version) return []
          const parsed = codec.parse(view.data)
          return parsed === null ? [] : [{ ...parsed, id: view.id, name: view.name }]
        },
      ),
    [codec, loaded, status],
  )

  const retry = useCallback(() => setLoadKey((key) => key + 1), [])

  const save = useCallback(
    (name: string, view: TView) =>
      new Promise<string | null>((resolve) => {
        const fail = (limitReached: boolean) => {
          setChangeError(limitReached ? 'limit' : 'save')
          resolve(null)
        }
        commitSave({
          variables: {
            input: { scope, name, version: codec.version, data: codec.serialize(view) },
          },
          onCompleted: (response, errors) => {
            const saved = response.saveSavedView
            if (errors?.length || !saved) {
              fail(hasRule(errors ?? [], 'LIMIT_REACHED'))
              return
            }
            setChangeError(null)
            setLoaded((current) => {
              if (!current) return current
              const exists = current.views.some(({ id }) => id === saved.id)
              const views = exists
                ? current.views.map((item) => (item.id === saved.id ? saved : item))
                : [...current.views, saved]
              return { ...current, views }
            })
            resolve(saved.id)
          },
          onError: (error) => fail(hasRule(relayErrorsOf(error), 'LIMIT_REACHED')),
        })
      }),
    [codec, commitSave, scope],
  )

  const remove = useCallback(
    (id: string) =>
      new Promise<boolean>((resolve) => {
        const fail = () => {
          setChangeError('delete')
          resolve(false)
        }
        commitDelete({
          variables: { id },
          onCompleted: (_, errors) => {
            if (errors?.length) {
              fail()
              return
            }
            setChangeError(null)
            setLoaded((current) =>
              current
                ? { ...current, views: current.views.filter((view) => view.id !== id) }
                : current,
            )
            resolve(true)
          },
          onError: fail,
        })
      }),
    [commitDelete],
  )

  return {
    status,
    items,
    isSaving: isSaving || isDeleting,
    changeError,
    retry,
    save,
    remove,
  }
}

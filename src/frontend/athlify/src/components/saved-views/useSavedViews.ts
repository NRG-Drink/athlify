import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchQuery, graphql, useMutation, useRelayEnvironment } from 'react-relay'
import type { SavedViewScope, useSavedViewsQuery } from './__generated__/useSavedViewsQuery.graphql'
import type { useSavedViewsSaveMutation } from './__generated__/useSavedViewsSaveMutation.graphql'
import type { useSavedViewsDeleteMutation } from './__generated__/useSavedViewsDeleteMutation.graphql'
import type { useSavedViewsUpdateMutation } from './__generated__/useSavedViewsUpdateMutation.graphql'
import type { useSavedViewsReorderMutation } from './__generated__/useSavedViewsReorderMutation.graphql'
import type { useSavedViewsColorMutation } from './__generated__/useSavedViewsColorMutation.graphql'
import type { TagColor } from '../../lib/tagColors'

export type { SavedViewScope }

const savedViewsQuery = graphql`
  query useSavedViewsQuery($scope: SavedViewScope!) {
    savedViews(scope: $scope) {
      id
      name
      color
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
      color
      version
      data
    }
  }
`

const updateSavedViewMutation = graphql`
  mutation useSavedViewsUpdateMutation($id: ID!, $input: SavedViewUpdateInput!) {
    updateSavedView(id: $id, savedView: $input) {
      id
      name
      color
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

const reorderSavedViewsMutation = graphql`
  mutation useSavedViewsReorderMutation($scope: SavedViewScope!, $ids: [ID!]!) {
    reorderSavedViews(scope: $scope, ids: $ids) {
      id
    }
  }
`

const colorSavedViewMutation = graphql`
  mutation useSavedViewsColorMutation($id: ID!, $color: TagColor) {
    setSavedViewColor(id: $id, color: $color) {
      id
      color
    }
  }
`

/** Longest name of a saved view; the server enforces the same limit. */
export const maxSavedViewNameLength = 80

/** How many views a page keeps at most; the server enforces the same limit. */
export const maxSavedViewsPerScope = 100

/** Turns the payload of one page's saved views into its view type and back. */
export interface SavedViewCodec<TView> {
  /** Version of the payload format this page writes. */
  version: number
  /** The view of a stored payload, or `null` when its version or content is not usable. */
  parse: (data: unknown, version: number) => TView | null
  serialize: (view: TView) => Record<string, unknown>
}

/** A saved view as the page uses it: the parsed payload plus its server id, name and colour. */
export type StoredSavedView<TView> = TView & { id: string; name: string; color: TagColor | null }

export type SavedViewsStatus = 'loading' | 'ready' | 'error'

/**
 * What went wrong with the last change; `limit` means the page already holds the most views and
 * `nameTaken` that another view of the page already has the name.
 */
export type SavedViewsChangeError =
  'save' | 'update' | 'delete' | 'reorder' | 'limit' | 'nameTaken' | null

/** The last change that succeeded and is announced to assistive technology. */
export type SavedViewsNotice = 'created' | 'copied' | 'updated' | 'deleted' | null

export interface SavedViews<TView> {
  status: SavedViewsStatus
  items: StoredSavedView<TView>[]
  isSaving: boolean
  changeError: SavedViewsChangeError
  notice: SavedViewsNotice
  retry: () => void
  /**
   * Stores a view under the name; resolves to its id, or `null` when it was not stored. `notice`
   * is what is announced afterwards and `color` the colour of a new view.
   */
  save: (
    name: string,
    view: TView,
    notice?: 'created' | 'copied',
    color?: TagColor | null,
  ) => Promise<string | null>
  /** Sets the colour, `null` for an automatic one, at once; resolves to false if it is put back. */
  recolor: (id: string, color: TagColor | null) => Promise<boolean>
  /** Replaces the payload of a view, and its name when one is given; resolves to whether it was. */
  update: (id: string, view: TView, name?: string) => Promise<boolean>
  /** Removes a view; resolves to whether it was removed. */
  remove: (id: string) => Promise<boolean>
  /** Orders the views at once and on the server; resolves to false if the order is put back. */
  reorder: (ids: string[]) => Promise<boolean>
}

/** The kind of the last action that can be taken back. */
export type SavedViewUndoKind = 'switch' | 'discard' | 'save' | 'delete'

/** The saved-view controls a page hands to its toolbar. */
export interface SavedViewControls<
  TItem extends { id: string; name: string; color?: TagColor | null },
> {
  items: TItem[]
  /** Id of the view the user chose, or an empty string; it stays while the state differs from it. */
  selectedId: string
  /** Whether the current state differs from the selected view. */
  isModified: boolean
  status: SavedViewsStatus
  isSaving: boolean
  changeError: SavedViewsChangeError
  notice: SavedViewsNotice
  /** Whether the page can be stored as a view now, for example not while it has no columns. */
  canSave: boolean
  /** The last action that can be taken back; the name is empty when no view was chosen. */
  undo: { kind: SavedViewUndoKind; name: string } | null
  /** Shows a view, or none for an empty id; asks first when there are unsaved changes. */
  onApply: (id: string) => void
  /** The view with unsaved changes while the user is asked about them before a switch. */
  switchQuestion: { id: string; name: string } | null
  /** Saves the changes, then shows the view that was asked for. */
  onSaveAndSwitch: () => Promise<void>
  /** Shows the view that was asked for and drops the changes. */
  onDiscardAndSwitch: () => void
  /** Cancels the switch. */
  onStay: () => void
  /** Drops the changes to the chosen view. */
  onDiscard: () => void
  /** Stores the current state as a new view and selects it; resolves to whether it was stored. */
  onCreate: (name: string) => Promise<boolean>
  /** Stores a copy of the selected view and selects the copy; resolves to whether it was stored. */
  onCopy: () => Promise<boolean>
  /** Replaces the selected view with the current state. */
  onSave: () => Promise<boolean>
  /** Renames the selected view and keeps what it stores. */
  onRename: (name: string) => Promise<boolean>
  /** Gives any view a colour, `null` for an automatic one; resolves to whether it was stored. */
  onRecolor: (id: string, color: TagColor | null) => Promise<boolean>
  /** Deletes the selected view; resolves to whether it was deleted. */
  onDelete: () => Promise<boolean>
  /** Puts the views in the order of the ids; resolves to whether it was stored. */
  onReorder: (ids: string[]) => Promise<boolean>
  onUndo: () => Promise<void>
  onDismissUndo: () => void
  onRetry: () => void
}

/** Whether the trimmed name is usable for a view; `exceptId` is the view that is renamed. */
export function isUsableSavedViewName(
  name: string,
  items: readonly { id: string; name: string }[],
  exceptId = '',
) {
  return (
    name !== '' &&
    name.length <= maxSavedViewNameLength &&
    !items.some(
      (view) => view.id !== exceptId && view.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    )
  )
}

/**
 * The name of a copy: the name with `(suffix)`, or `(suffix 2)`, `(suffix 3)` … while it is taken.
 * The base is cut so that the result fits the name limit.
 */
export function copiedSavedViewName(
  name: string,
  suffix: string,
  items: readonly { id: string; name: string }[],
) {
  for (let count = 1; ; count++) {
    const tag = ` (${count === 1 ? suffix : `${suffix} ${count}`})`
    const candidate = `${name.slice(0, maxSavedViewNameLength - tag.length).trimEnd()}${tag}`
    if (isUsableSavedViewName(candidate, items)) return candidate
  }
}

type ServerView = {
  id: string
  name: string
  color?: string | null
  version: number
  data: unknown
}

type ErrorWithExtensions = { extensions?: Record<string, unknown> | null }

function hasRule(errors: readonly unknown[], rule: string) {
  return errors.some((error) => (error as ErrorWithExtensions).extensions?.rule === rule)
}

function inOrderOf(views: readonly ServerView[], ids: readonly string[]) {
  const place = ({ id }: ServerView) => (ids.includes(id) ? ids.indexOf(id) : ids.length)
  return [...views].sort((left, right) => place(left) - place(right))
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
  const [notice, setNotice] = useState<SavedViewsNotice>(null)
  const [commitSave, isSaving] = useMutation<useSavedViewsSaveMutation>(saveSavedViewMutation)
  const [commitUpdate, isUpdating] =
    useMutation<useSavedViewsUpdateMutation>(updateSavedViewMutation)
  const [commitDelete, isDeleting] =
    useMutation<useSavedViewsDeleteMutation>(deleteSavedViewMutation)
  const [commitReorder] = useMutation<useSavedViewsReorderMutation>(reorderSavedViewsMutation)
  const [commitColor] = useMutation<useSavedViewsColorMutation>(colorSavedViewMutation)
  const ordering = useRef({
    confirmed: [] as string[],
    pending: 0,
    sent: Promise.resolve(true),
  })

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
          const parsed = codec.parse(view.data, view.version)
          const color = (view.color ?? null) as TagColor | null
          return parsed === null ? [] : [{ ...parsed, id: view.id, name: view.name, color }]
        },
      ),
    [codec, loaded, status],
  )

  const retry = useCallback(() => setLoadKey((key) => key + 1), [])

  const save = useCallback(
    (
      name: string,
      view: TView,
      notice: 'created' | 'copied' = 'created',
      color: TagColor | null = null,
    ) =>
      new Promise<string | null>((resolve) => {
        const fail = (limitReached: boolean) => {
          setNotice(null)
          setChangeError(limitReached ? 'limit' : 'save')
          resolve(null)
        }
        commitSave({
          variables: {
            input: {
              scope,
              name,
              color,
              version: codec.version,
              data: codec.serialize(view),
            },
          },
          onCompleted: (response, errors) => {
            const saved = response.saveSavedView
            if (errors?.length || !saved) {
              fail(hasRule(errors ?? [], 'LIMIT_REACHED'))
              return
            }
            setChangeError(null)
            setNotice(notice)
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

  const replaceStored = useCallback(
    (stored: ServerView) =>
      setLoaded((current) =>
        current
          ? {
              ...current,
              views: current.views.map((item) => (item.id === stored.id ? stored : item)),
            }
          : current,
      ),
    [],
  )

  const update = useCallback(
    (id: string, view: TView, name?: string) =>
      new Promise<boolean>((resolve) => {
        const fail = (nameTaken: boolean) => {
          setNotice(null)
          setChangeError(nameTaken ? 'nameTaken' : 'update')
          resolve(false)
        }
        setNotice(null)
        commitUpdate({
          variables: {
            id,
            input: { name: name ?? null, version: codec.version, data: codec.serialize(view) },
          },
          onCompleted: (response, errors) => {
            const stored = response.updateSavedView
            if (errors?.length || !stored) {
              fail(hasRule(errors ?? [], 'NAME_TAKEN'))
              return
            }
            setChangeError(null)
            setNotice('updated')
            replaceStored(stored)
            resolve(true)
          },
          onError: (error) => fail(hasRule(relayErrorsOf(error), 'NAME_TAKEN')),
        })
      }),
    [codec, commitUpdate, replaceStored],
  )

  const remove = useCallback(
    (id: string) =>
      new Promise<boolean>((resolve) => {
        const fail = () => {
          setNotice(null)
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
            setNotice('deleted')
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

  const showColor = useCallback(
    (id: string, color: string | null) =>
      setLoaded((current) =>
        current
          ? {
              ...current,
              views: current.views.map((item) => (item.id === id ? { ...item, color } : item)),
            }
          : current,
      ),
    [],
  )

  const recolor = useCallback(
    (id: string, color: TagColor | null) =>
      new Promise<boolean>((resolve) => {
        const previous = loaded?.views.find((view) => view.id === id)?.color ?? null
        const fail = () => {
          showColor(id, previous)
          setChangeError('update')
          resolve(false)
        }
        setNotice(null)
        setChangeError(null)
        showColor(id, color)
        commitColor({
          variables: { id, color },
          onCompleted: (response, errors) => {
            if (errors?.length || !response.setSavedViewColor) {
              fail()
              return
            }
            setNotice('updated')
            resolve(true)
          },
          onError: fail,
        })
      }),
    [commitColor, loaded, showColor],
  )

  const showOrder = useCallback(
    (ids: readonly string[]) =>
      setLoaded((current) =>
        current ? { ...current, views: inOrderOf(current.views, ids) } : current,
      ),
    [],
  )

  const reorder = useCallback(
    (ids: string[]) => {
      const state = ordering.current
      if (state.pending === 0) state.confirmed = loaded?.views.map(({ id }) => id) ?? []
      state.pending++
      setNotice(null)
      setChangeError(null)
      showOrder(ids)
      const send = () =>
        new Promise<boolean>((resolve) => {
          const finish = (stored: boolean) => {
            state.pending--
            if (stored) {
              state.confirmed = ids
            } else if (state.pending === 0) {
              showOrder(state.confirmed)
              setChangeError('reorder')
            }
            resolve(stored)
          }
          commitReorder({
            variables: { scope, ids },
            onCompleted: (_, errors) => finish(!errors?.length),
            onError: () => finish(false),
          })
        })
      state.sent = state.sent.then(send)
      return state.sent
    },
    [commitReorder, loaded, scope, showOrder],
  )

  return {
    status,
    items,
    isSaving: isSaving || isUpdating || isDeleting,
    changeError,
    notice,
    retry,
    save,
    update,
    remove,
    reorder,
    recolor,
  }
}

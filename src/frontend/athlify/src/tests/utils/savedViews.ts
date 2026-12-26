import type { Variables } from 'relay-runtime'
import type { SavedViewScope } from '../../components/saved-views/useSavedViews'

export const SAVED_VIEWS_QUERY = 'useSavedViewsQuery'
export const SAVE_SAVED_VIEW = 'useSavedViewsSaveMutation'
export const UPDATE_SAVED_VIEW = 'useSavedViewsUpdateMutation'
export const DELETE_SAVED_VIEW = 'useSavedViewsDeleteMutation'
export const REORDER_SAVED_VIEWS = 'useSavedViewsReorderMutation'
export const COLOR_SAVED_VIEW = 'useSavedViewsColorMutation'

export type ServerSavedView = {
  id: string
  scope: SavedViewScope
  name: string
  color?: string | null
  version: number
  data: unknown
}

type SavedViewInput = Omit<ServerSavedView, 'id'>

const shape = ({ id, name, color = null, version, data }: ServerSavedView) => ({
  id,
  name,
  color,
  version,
  data,
})

/**
 * An in-memory stand-in for the saved-view API: answers the saved-view operations like the server
 * does (upsert by scope and name, update by id) and returns `undefined` for every other operation.
 * Changes are answered asynchronously, as over a network.
 */
export function createSavedViewsServer(initial: ServerSavedView[] = []) {
  const views = [...initial]
  let nextId = views.length + 1

  const answer = (operation: string, variables: Variables): unknown => {
    if (operation === SAVED_VIEWS_QUERY) {
      return {
        data: { savedViews: views.filter((view) => view.scope === variables.scope).map(shape) },
      }
    }
    if (operation === SAVE_SAVED_VIEW) {
      const input = variables.input as SavedViewInput
      const existing = views.find((view) => view.scope === input.scope && view.name === input.name)
      if (existing) {
        Object.assign(existing, { version: input.version, data: input.data })
        return { data: { saveSavedView: shape(existing) } }
      }
      const created = { ...input, id: `SavedView:${nextId++}` }
      views.push(created)
      return { data: { saveSavedView: shape(created) } }
    }
    if (operation === UPDATE_SAVED_VIEW) {
      const existing = views.find((view) => view.id === variables.id)
      if (!existing) return { data: { updateSavedView: null } }
      const input = variables.input as Pick<SavedViewInput, 'version' | 'data'> & {
        name?: string | null
      }
      if (
        input.name &&
        views.some(
          (view) =>
            view.scope === existing.scope && view.id !== existing.id && view.name === input.name,
        )
      ) {
        return {
          data: null,
          errors: [
            {
              message: 'taken',
              extensions: { code: 'VALIDATION_ERROR', field: 'name', rule: 'NAME_TAKEN' },
            },
          ],
        }
      }
      Object.assign(existing, {
        version: input.version,
        data: input.data,
        ...(input.name ? { name: input.name } : {}),
      })
      return { data: { updateSavedView: shape(existing) } }
    }
    if (operation === COLOR_SAVED_VIEW) {
      const existing = views.find((view) => view.id === variables.id)
      if (!existing) return { data: { setSavedViewColor: null } }
      existing.color = variables.color as string | null
      return { data: { setSavedViewColor: { id: existing.id, color: existing.color } } }
    }
    if (operation === DELETE_SAVED_VIEW) {
      const index = views.findIndex((view) => view.id === variables.id)
      if (index < 0) return { data: { deleteSavedView: null } }
      views.splice(index, 1)
      return { data: { deleteSavedView: variables.id } }
    }
    if (operation === REORDER_SAVED_VIEWS) {
      const ids = variables.ids as string[]
      const place = (view: ServerSavedView) =>
        ids.includes(view.id) ? ids.indexOf(view.id) : ids.length
      views.sort((left, right) => place(left) - place(right))
      return {
        data: {
          reorderSavedViews: views.filter((view) => view.scope === variables.scope).map(shape),
        },
      }
    }
    return undefined
  }

  const handle = (operation: string, variables: Variables): unknown => {
    const response = answer(operation, variables)
    return response === undefined || operation === SAVED_VIEWS_QUERY
      ? response
      : Promise.resolve(response)
  }

  /** The stored views of a scope, as the server holds them. */
  const of = (scope: SavedViewScope) => views.filter((view) => view.scope === scope)

  return { handle, views, of }
}

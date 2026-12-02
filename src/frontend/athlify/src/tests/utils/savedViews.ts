import type { Variables } from 'relay-runtime'
import type { SavedViewScope } from '../../components/saved-views/useSavedViews'

export const SAVED_VIEWS_QUERY = 'useSavedViewsQuery'
export const SAVE_SAVED_VIEW = 'useSavedViewsSaveMutation'
export const DELETE_SAVED_VIEW = 'useSavedViewsDeleteMutation'

export type ServerSavedView = {
  id: string
  scope: SavedViewScope
  name: string
  version: number
  data: unknown
}

type SavedViewInput = Omit<ServerSavedView, 'id'>

const shape = ({ id, name, version, data }: ServerSavedView) => ({ id, name, version, data })

/**
 * An in-memory stand-in for the saved-view API: answers the saved-view operations like the server
 * does (upsert by scope and name) and returns `undefined` for every other operation.
 */
export function createSavedViewsServer(initial: ServerSavedView[] = []) {
  const views = [...initial]
  let nextId = views.length + 1

  const handle = (operation: string, variables: Variables): unknown => {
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
    if (operation === DELETE_SAVED_VIEW) {
      const index = views.findIndex((view) => view.id === variables.id)
      if (index < 0) return { data: { deleteSavedView: null } }
      views.splice(index, 1)
      return { data: { deleteSavedView: variables.id } }
    }
    return undefined
  }

  /** The stored views of a scope, as the server holds them. */
  const of = (scope: SavedViewScope) => views.filter((view) => view.scope === scope)

  return { handle, views, of }
}

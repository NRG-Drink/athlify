import type { Handler } from '../../utils/relay'

export const bicycle = {
  __typename: 'Bike',
  __isEquipment: 'Bike',
  id: 'bike-1',
  uid: 'e91b60c0-22ce-4a31-9df5-6dca3f18125d',
  photoId: null,
  brand: 'Canyon',
  model: 'Grail',
  nickname: 'Gravi',
  purchaseDate: '2026-09-12',
  deactivationDate: null,
  description: null,
  price: null,
  source: 'MANUAL',
  totalDistance: 1240.5,
  totalTime: 162000,
  tags: [{ id: 'tag-1', name: 'Gravel' }],
  gadgets: [
    {
      id: 'gadget-1',
      brand: 'Garmin',
      model: 'Edge',
      nickname: 'Computer',
      deactivationDate: null,
    },
  ],
  maintenanceCycles: [
    {
      id: 'cycle-1',
      name: 'Kette reinigen',
      intervalDistance: 500,
      intervalDays: null,
      lastServiceDate: '2026-01-01',
      description: 'Kette und Kassette prüfen',
      distanceSinceService: 600,
      daysSinceService: 30,
      status: 'DUE',
      bike: { id: 'bike-1' },
      gadget: null,
    },
  ],
}

export const gadget = {
  __typename: 'Gadget',
  __isEquipment: 'Gadget',
  id: 'gadget-1',
  uid: '5d0f6c6e-3b7c-4a43-9a3e-0e2f4b8f7a11',
  photoId: null,
  brand: 'Garmin',
  model: 'Edge',
  nickname: 'Computer',
  purchaseDate: null,
  deactivationDate: null,
  description: null,
  price: null,
  source: 'MANUAL',
  totalDistance: 320,
  totalTime: 36000,
  tags: [],
  bikes: [{ id: 'bike-1', nickname: 'Gravi', brand: 'Canyon', model: 'Grail' }],
  maintenanceCycles: [],
}

const inUse = (item: object) => {
  const { deactivationDate } = item as { deactivationDate?: string | null }
  return !deactivationDate || deactivationDate > new Date().toISOString().slice(0, 10)
}

/** One page of the gadget grid, as the `gadgets` connection answers it. */
export const gadgetPage = (items: readonly object[], endCursor: string | null = null) => ({
  edges: items.map((node, index) => ({ cursor: `${endCursor ?? 'end'}-${index}`, node })),
  pageInfo: { hasNextPage: endCursor !== null, endCursor },
})

export const garage = ({
  bikes = [bicycle],
  gadgets = [gadget],
  tags = [{ id: 'tag-1', name: 'Gravel' }],
  grid,
}: {
  bikes?: readonly object[] | null
  gadgets?: readonly object[] | null
  tags?: readonly object[]
  grid?: ReturnType<typeof gadgetPage>
} = {}) => ({
  data: {
    activeGadgets: grid ?? gadgetPage((gadgets ?? []).filter(inUse)),
    tags: { nodes: tags, pageInfo: { hasNextPage: false } },
    bikes: { nodes: bikes, pageInfo: { hasNextPage: false } },
    gadgets: { nodes: gadgets, pageInfo: { hasNextPage: false } },
    inactiveCycles: {
      totalCount: [...(bikes ?? []), ...(gadgets ?? [])]
        .flatMap((item) => (item as Equipment).maintenanceCycles ?? [])
        .filter((cycle) => cycle.status === 'INACTIVE').length,
    },
  },
})

interface Cycle {
  id: string
  status: string
}

interface Equipment {
  id: string
  brand: string
  model: string
  nickname?: string | null
  purchaseDate?: string | null
  maintenanceCycles?: readonly Cycle[]
  bikes?: readonly { id: string }[]
}

const URGENCY = ['DUE', 'DUE_SOON', 'UNKNOWN', 'OK', 'INACTIVE']

interface ListVariables {
  status?: readonly string[] | null
  bike?: string | null
  gadget?: string | null
  includeRelated?: boolean
  count?: number
  cursor?: string | null
}

/** The maintenance list of the given equipment, filtered, ordered and paged like the server does. */
export function maintenanceList(
  bikes: readonly object[],
  gadgets: readonly object[],
  { status, bike, gadget, includeRelated = true, count = 20, cursor }: ListVariables,
) {
  const owners = [
    ...(bikes as readonly Equipment[]).map((item) => ({ item, kind: 'bike' as const })),
    ...(gadgets as readonly Equipment[]).map((item) => ({ item, kind: 'gadget' as const })),
  ]
  const mountedOn = (gadgetId: string, bikeId: string) =>
    (gadgets as readonly Equipment[]).some(
      (item) => item.id === gadgetId && item.bikes?.some(({ id }) => id === bikeId),
    )
  const inFocus = (item: Equipment, kind: 'bike' | 'gadget') => {
    if (bike) {
      return kind === 'bike' ? item.id === bike : includeRelated && mountedOn(item.id, bike)
    }
    if (gadget) {
      return kind === 'gadget' ? item.id === gadget : includeRelated && mountedOn(gadget, item.id)
    }
    return true
  }
  const nodes = owners
    .filter(({ item, kind }) => inFocus(item, kind))
    .flatMap(({ item, kind }) =>
      (item.maintenanceCycles ?? []).map((cycle) => {
        const owner = {
          id: item.id,
          brand: item.brand,
          model: item.model,
          nickname: item.nickname ?? null,
          purchaseDate: item.purchaseDate ?? null,
        }
        return {
          ...cycle,
          __typename: 'MaintenanceCycle',
          bike: kind === 'bike' ? owner : null,
          gadget: kind === 'gadget' ? owner : null,
        }
      }),
    )
    .filter((node) => status?.includes(node.status) ?? node.status !== 'INACTIVE')
    .sort((a, b) => URGENCY.indexOf(a.status) - URGENCY.indexOf(b.status))
  const start = cursor ? Number(cursor) : 0
  const page = nodes.slice(start, start + count)
  return {
    data: {
      maintenanceCycles: {
        totalCount: nodes.length,
        edges: page.map((node, index) => ({ cursor: String(start + index + 1), node })),
        pageInfo: {
          hasNextPage: start + count < nodes.length,
          endCursor: String(start + page.length),
        },
      },
    },
  }
}

/** Answers the maintenance list from the equipment the handler gives the page query. */
export function withMaintenance(handler: Handler): Handler {
  return (operation, variables) => {
    if (operation === 'GaragePageQuery') {
      const answer = handler(operation, variables) as ReturnType<typeof garage>
      if (!answer?.data?.bikes) return answer
      const { bikes, gadgets } = answer.data
      const list = maintenanceList(bikes.nodes ?? [], gadgets.nodes ?? [], {
        count: variables.cycleCount as number,
      })
      return { ...answer, data: { ...answer.data, ...list.data } }
    }
    if (!operation.startsWith('MaintenanceList')) return handler(operation, variables)
    const page = handler('GaragePageQuery', variables) as ReturnType<typeof garage>
    return maintenanceList(page.data.bikes.nodes ?? [], page.data.gadgets.nodes ?? [], variables)
  }
}

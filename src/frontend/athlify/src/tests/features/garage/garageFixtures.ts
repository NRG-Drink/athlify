export const bicycle = {
  __typename: 'Bike',
  __isEquipment: 'Bike',
  id: 'bike-1',
  uid: 'e91b60c0-22ce-4a31-9df5-6dca3f18125d',
  hasPhoto: false,
  brand: 'Canyon',
  model: 'Grail',
  nickname: 'Gravi',
  purchaseDate: '2026-09-12',
  deactivationDate: null,
  description: null,
  price: null,
  source: 'MANUAL',
  totalDistance: 1240.5,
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
  brand: 'Garmin',
  model: 'Edge',
  nickname: 'Computer',
  purchaseDate: null,
  deactivationDate: null,
  description: null,
  price: null,
  source: 'MANUAL',
  totalDistance: 320,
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
  },
})

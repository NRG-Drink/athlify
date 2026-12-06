export const bicycle = {
  __typename: 'Vehicle',
  __isEquipment: 'Vehicle',
  id: 'vehicle-1',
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
      vehicle: { id: 'vehicle-1' },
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
  vehicles: [{ id: 'vehicle-1', nickname: 'Gravi', brand: 'Canyon', model: 'Grail' }],
  maintenanceCycles: [],
}

export const garage = ({
  vehicles = [bicycle],
  gadgets = [gadget],
  tags = [{ id: 'tag-1', name: 'Gravel' }],
}: {
  vehicles?: readonly object[] | null
  gadgets?: readonly object[] | null
  tags?: readonly object[]
} = {}) => ({
  data: {
    tags: { nodes: tags, pageInfo: { hasNextPage: false } },
    vehicles: { nodes: vehicles, pageInfo: { hasNextPage: false } },
    gadgets: { nodes: gadgets, pageInfo: { hasNextPage: false } },
  },
})

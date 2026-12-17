const eventType = (key: string, name: string, color: string) => ({
  __typename: 'EventType',
  id: `type-${key}`,
  name,
  color,
})

export const repairType = eventType('repair', 'Reparatur', 'PURPLE')
export const goalType = eventType('goal', 'Ziel', 'BLUE')
export const otherType = eventType('other', 'Sonstiges', 'PURPLE')

/** The `eventTypes` field of a page query. */
export const eventTypes = {
  nodes: [otherType, repairType, goalType],
  pageInfo: { hasNextPage: false },
}

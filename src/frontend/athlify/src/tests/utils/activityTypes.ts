const activityType = (key: string, name: string) => ({
  __typename: 'ActivityType',
  id: `type-${key}`,
  name,
  color: 'BLUE',
})

export const roadType = activityType('road', 'Strasse')
export const mountainType = activityType('mountain', 'Mountainbike')
export const gravelType = activityType('gravel', 'Gravel')
export const indoorType = activityType('indoor', 'Indoor')

/** The `activityTypes` field of a page query. */
export const activityTypes = {
  nodes: [roadType, mountainType, gravelType, indoorType],
  pageInfo: { hasNextPage: false },
}

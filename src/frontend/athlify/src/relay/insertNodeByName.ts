import type { RecordSourceSelectorProxy } from 'relay-runtime'

/** Adds a record to the `nodes` of a loaded connection (`connectionId`), keeping them alphabetical. */
export function insertNodeByName(
  store: RecordSourceSelectorProxy,
  connectionId: string | undefined,
  id: string | undefined,
) {
  const created = id ? store.get(id) : undefined
  const connection = connectionId ? store.get(connectionId) : undefined
  if (!created || !connection) return
  const nodes = (connection.getLinkedRecords('nodes') ?? []).filter((node) => node != null)
  const next = [...nodes, created].sort((a, b) =>
    String(a.getValue('name')).localeCompare(String(b.getValue('name'))),
  )
  connection.setLinkedRecords(next, 'nodes')
}

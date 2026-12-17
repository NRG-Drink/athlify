import { useGridFilter, type CustomFilterProps } from 'ag-grid-react'
import { Checklist } from '../../components/Checklist'
import type { FilterOption } from './activityFilters'
import type { ActivityRow } from './ActivitiesGridTypes'

type ActivityListFilterModel = { values: string[] }

/** AG Grid passes the column's `filterParams` to a custom filter as top-level props. */
type ActivityGridChecklistFilterProps = Pick<
  CustomFilterProps<ActivityRow, unknown, ActivityListFilterModel>,
  'model' | 'onModelChange'
> & {
  options?: readonly FilterOption[]
  label?: string
  hasMore?: boolean
  searchable?: boolean
}

export function ActivityGridChecklistFilter({
  model,
  onModelChange,
  options = [],
  label = '',
  hasMore = false,
  searchable,
}: ActivityGridChecklistFilterProps) {
  const selected = model?.values ?? options.map(({ id }) => id)
  const visibleOptions = [
    ...options,
    ...selected
      .filter((id) => !options.some((option) => option.id === id))
      .map((id) => ({ id, label: id })),
  ]

  useGridFilter({ doesFilterPass: () => true })

  return (
    <Checklist
      label={label}
      options={visibleOptions}
      value={selected}
      searchable={searchable}
      hasMore={hasMore}
      onChange={(values) => {
        if (values.length === 0 || (!hasMore && values.length === options.length)) {
          onModelChange(null)
        } else {
          onModelChange({ values })
        }
      }}
    />
  )
}

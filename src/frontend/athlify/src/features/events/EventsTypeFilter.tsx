import { Box } from '@chakra-ui/react'
import { useGridFilter, type CustomFilterProps } from 'ag-grid-react'
import { useTranslation } from 'react-i18next'

type TypeFilterModel = { values: string[] }
/** AG Grid passes the column's `filterParams` to a custom filter as top-level props. */
type TypeFilterParams = Pick<
  CustomFilterProps<unknown, unknown, TypeFilterModel>,
  'model' | 'onModelChange'
> & {
  options?: readonly { id: string; label: string }[]
}

export function EventsTypeFilter({ model, onModelChange, options = [] }: TypeFilterParams) {
  const { t } = useTranslation()
  useGridFilter({ doesFilterPass: () => true })

  const selectedTypes = model?.values ?? null
  const allSelected = selectedTypes === null
  const allIds = options.map(({ id }) => id)

  const updateSelection = (values: string[] | null) => {
    onModelChange(values === null ? null : { values })
  }

  return (
    <Box
      display="grid"
      gap="2"
      padding="4"
      role="group"
      aria-label={t('events.typeFilter.ariaLabel')}
    >
      <Box as="label" display="flex" alignItems="center" gap="2" cursor="pointer">
        <input
          type="checkbox"
          aria-label={t('events.typeFilter.selectAll')}
          checked={allSelected}
          onChange={(event) => updateSelection(event.target.checked ? null : [])}
        />
        {t('events.typeFilter.selectAll')}
      </Box>
      {options.map(({ id, label }) => (
        <Box as="label" key={id} display="flex" alignItems="center" gap="2" cursor="pointer">
          <input
            type="checkbox"
            aria-label={label}
            checked={allSelected || selectedTypes.includes(id)}
            onChange={(event) => {
              const current = selectedTypes ?? allIds
              const next = event.target.checked
                ? [...current, id]
                : current.filter((selected) => selected !== id)
              updateSelection(
                next.length === allIds.length
                  ? null
                  : allIds.filter((value) => next.includes(value)),
              )
            }}
          />
          {label}
        </Box>
      ))}
    </Box>
  )
}

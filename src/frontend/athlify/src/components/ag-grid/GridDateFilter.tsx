import { Box, NativeSelect } from '@chakra-ui/react'
import { useGridFilter, type CustomFilterProps } from 'ag-grid-react'
import { useTranslation } from 'react-i18next'
import { RelativeDateField } from '../RelativeDateField'

/** The date filter model of a grid column; a date is `YYYY-MM-DD` or a relative date such as `now-7d`. */
export interface GridDateFilterModel {
  type: string
  filterType: 'date'
  dateFrom?: string
  dateTo?: string
}

/** Settings of a date column filter, passed as the column's `filterParams`. */
export interface GridDateFilterSettings {
  /** Translation namespace holding `gridFilter.*`, for example `events`. */
  namespace: string
  /** For a column that always holds a value, which leaves out "blank" and "not blank". */
  required?: boolean
}

type GridDateFilterProps = Pick<
  CustomFilterProps<unknown, unknown, GridDateFilterModel>,
  'model' | 'onModelChange'
> &
  GridDateFilterSettings

const valueTypes = ['equals', 'notEqual', 'lessThan', 'greaterThan', 'inRange'] as const
const blankTypes = ['blank', 'notBlank'] as const

const dateOf = (value: string | undefined) => (value ? value.slice(0, 10).trim() : '')

export function GridDateFilter({ model, onModelChange, namespace, required }: GridDateFilterProps) {
  const { t } = useTranslation()
  useGridFilter({ doesFilterPass: () => true })

  const type = model && model.type !== 'none' ? model.type : 'none'
  const types = required ? valueTypes : [...valueTypes, ...blankTypes]
  const needsDate = (valueTypes as readonly string[]).includes(type)

  const changeType = (next: string) => {
    if (next === 'none') {
      onModelChange(null)
      return
    }
    onModelChange({
      type: next,
      filterType: 'date',
      ...(model?.dateFrom && (valueTypes as readonly string[]).includes(next)
        ? { dateFrom: model.dateFrom }
        : {}),
      ...(next === 'inRange' && model?.dateTo ? { dateTo: model.dateTo } : {}),
    })
  }

  const changeDate = (field: 'dateFrom' | 'dateTo', value: string) => {
    onModelChange({ ...model, type, filterType: 'date', [field]: value || undefined })
  }

  const fromLabel = t(type === 'inRange' ? 'relativeDate.rangeFrom' : 'relativeDate.date')

  return (
    <Box display="grid" gap="2" padding="3" minW="16rem">
      <NativeSelect.Root size="sm">
        <NativeSelect.Field
          aria-label={t(`${namespace}.gridFilter.type`)}
          value={type}
          onChange={(event) => changeType(event.target.value)}
        >
          <option value="none">{t(`${namespace}.gridFilter.none`)}</option>
          {types.map((option) => (
            <option key={option} value={option}>
              {t(`${namespace}.gridFilter.options.${option}`)}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
      {needsDate && (
        <RelativeDateField
          label={fromLabel}
          value={dateOf(model?.dateFrom)}
          invalidDateText={t('relativeDate.invalidDate')}
          portalled={false}
          onCommit={(value) => changeDate('dateFrom', value)}
        />
      )}
      {type === 'inRange' && (
        <RelativeDateField
          label={t('relativeDate.rangeTo')}
          value={dateOf(model?.dateTo)}
          invalidDateText={t('relativeDate.invalidDate')}
          portalled={false}
          onCommit={(value) => changeDate('dateTo', value)}
        />
      )}
    </Box>
  )
}

import { Box, Button, Field, Textarea } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DateTimeField } from '../../components/DateTimeField'
import { FormColumns } from '../../components/FormColumns'
import { FormDialog } from '../../components/FormDialog'
import { FormSection } from '../../components/FormSection'
import { NumberField } from '../../components/NumberField'
import { formatDateTime } from '../../lib/dates'
import { numberText } from '../../lib/formValues'
import {
  toInput,
  validate,
  type BodyStatsFormErrors,
  type BodyStatsFormValues,
} from './bodyStatsForm'
import type { BodyStatsRow } from './BodyStatsGridTypes'
import { bodyStatsMetrics, type BodyStatsMetricKey } from './bodyStatsMetrics'
import { bodyStatsRowToValues } from './useBodyStatsCellEdit'
import { useBodyStatsMutations } from './useBodyStatsMutations'

/** The latest known value of each measurement: a new one starts with them. */
export type LatestBodyValues = Partial<Record<BodyStatsMetricKey, number>>

interface Props {
  /** The measurement to show and edit; without it the form adds a new one. */
  row?: BodyStatsRow
  latestValues: LatestBodyValues
  /** While the delete confirmation is open: the form steps aside and keeps what was typed. */
  hidden: boolean
  onClose: () => void
  /** The measurement was added or saved; `added` is the new one. */
  onSaved: (added?: BodyStatsRow) => void
  /** The measurement no longer exists on the server. */
  onGone: () => void
  onDelete: (row: BodyStatsRow) => void
}

function newValues(latest: LatestBodyValues): BodyStatsFormValues {
  return {
    date: formatDateTime(new Date()),
    weight: numberText(latest.weight),
    bodyFatPercentage: numberText(latest.bodyFatPercentage),
    musclePercentage: numberText(latest.musclePercentage),
    waterPercentage: numberText(latest.waterPercentage),
    boneMass: numberText(latest.boneMass),
    note: '',
  }
}

/** Adds a measurement, or shows and edits every value of an existing one. */
export function BodyStatsFormDialog({
  row,
  latestValues,
  hidden,
  onClose,
  onSaved,
  onGone,
  onDelete,
}: Props) {
  const { t } = useTranslation()
  const mutations = useBodyStatsMutations()
  const [values, setValues] = useState(() =>
    row ? bodyStatsRowToValues(row) : newValues(latestValues),
  )
  const [errors, setErrors] = useState<BodyStatsFormErrors>({})
  const [failedSaves, setFailedSaves] = useState(0)
  const form = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (failedSaves === 0) return
    const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    invalid?.scrollIntoView?.({ block: 'center' })
    invalid?.focus()
  }, [failedSaves])

  const set = (key: keyof BodyStatsFormValues, value: string) =>
    setValues((current) => ({ ...current, [key]: value }))

  const submit = () => {
    const found = validate(values, t)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFailedSaves((count) => count + 1)
      return
    }
    if (!row) {
      mutations.add(toInput(values), {
        onSuccess: (added) => {
          onSaved(added)
          onClose()
        },
      })
      return
    }
    mutations.update(row.id, toInput(values), {
      onSuccess: () => {
        onSaved()
        onClose()
      },
      onNotFound: () => {
        onGone()
        onClose()
      },
    })
  }

  return (
    <FormDialog
      open={!hidden}
      onOpenChange={(open) => !open && onClose()}
      title={t(row ? 'bodyStats.form.editTitle' : 'bodyStats.add.open')}
      submitLabel={t('form.save')}
      busy={mutations.isSaving}
      onSubmit={submit}
      size="xl"
      fullScreenOnPhone
      footerStart={
        row && (
          <Button variant="outline" colorPalette="red" onClick={() => onDelete(row)}>
            {t('bodyStats.delete.action')}
          </Button>
        )
      }
    >
      <Box ref={form}>
        <FormSection title={t('bodyStats.form.sections.measurement')}>
          <DateTimeField
            label={t('bodyStats.columns.date')}
            value={values.date}
            onChange={(value) => set('date', value)}
            error={errors.date}
            required
          />
        </FormSection>
        <FormSection title={t('bodyStats.form.sections.body')}>
          <FormColumns columns={{ base: 2, sm: 3, lg: 5 }}>
            {bodyStatsMetrics.map((metric) => (
              <NumberField
                key={metric.key}
                label={t(metric.labelKey)}
                unit={metric.unit}
                value={values[metric.key]}
                onChange={(value) => set(metric.key, value)}
                error={errors[metric.key]}
                required
              />
            ))}
          </FormColumns>
        </FormSection>
        <FormSection title={t('bodyStats.form.sections.notes')}>
          <Field.Root>
            <Field.Label>{t('bodyStats.columns.comment')}</Field.Label>
            <Textarea value={values.note} onChange={(event) => set('note', event.target.value)} />
          </Field.Root>
        </FormSection>
      </Box>
    </FormDialog>
  )
}

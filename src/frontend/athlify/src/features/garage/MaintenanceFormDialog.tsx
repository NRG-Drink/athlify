import { Box, Button, Field, Input, Stack, Text, Textarea } from '@chakra-ui/react'
import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DateField } from '../../components/DateField'
import { FormColumns } from '../../components/FormColumns'
import { FormDialog } from '../../components/FormDialog'
import { FormSection } from '../../components/FormSection'
import { NumberField } from '../../components/NumberField'
import { EntityPickerField } from '../../components/entity-picker/EntityPickerField'
import { useFocusFirstInvalid } from '../../hooks/useFocusFirstInvalid'
import { equipmentOptionLabel } from '../../lib/equipment'
import { inputLimit } from '../../lib/formValues'
import { localDateKey } from '../../lib/period'
import type { Gadget, MaintenanceCycle, Bike } from './garageTypes'
import {
  equipmentValue,
  MAX_CYCLE_DESCRIPTION_LENGTH,
  MAX_CYCLE_NAME_LENGTH,
  toMaintenanceInput,
  toMaintenanceValues,
  validateMaintenance,
  type MaintenanceErrors,
  type MaintenanceField,
  type MaintenanceFormValues,
} from './maintenanceValues'
import { useGarageMutations } from './useGarageMutations'
import { bikeOption, gadgetOption } from '../activities/activityPickerOptions'

interface MaintenanceFormDialogProps {
  cycle: MaintenanceCycle | null
  /** The equipment a new interval starts with. */
  equipment?: string
  /** Hidden while the delete is being confirmed; the input is kept. */
  hidden: boolean
  bikes: readonly Bike[]
  gadgets: readonly Gadget[]
  onClose: () => void
  /** Asks to delete the edited interval. */
  onDelete: () => void
  /** The server confirmed the save. */
  onSaved: () => void
}

export function MaintenanceFormDialog({
  cycle,
  equipment,
  hidden,
  bikes,
  gadgets,
  onClose,
  onDelete,
  onSaved,
}: MaintenanceFormDialogProps) {
  const { t } = useTranslation()
  const mutations = useGarageMutations()
  const [values, setValues] = useState<MaintenanceFormValues>(() => {
    const initial = toMaintenanceValues(cycle)
    return cycle || !equipment ? initial : { ...initial, equipment }
  })
  const [errors, setErrors] = useState<MaintenanceErrors>({})
  const [rejected, setRejected] = useState<MaintenanceErrors>({})
  const bodyRef = useRef<HTMLDivElement>(null)
  const intervalHintId = useId()
  useFocusFirstInvalid(bodyRef, rejected)

  const showErrors = (found: MaintenanceErrors) => {
    setErrors(found)
    setRejected(found)
  }

  const change = (field: MaintenanceField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current, [field]: undefined }
      if (field === 'intervalDays' && values.intervalDistance.trim() === '')
        next.intervalDistance = undefined
      return next
    })
  }

  const submit = () => {
    const found = validateMaintenance(values, t)
    showErrors(found)
    if (Object.keys(found).length > 0) return
    const input = toMaintenanceInput(values)
    const callbacks = { onSuccess: onSaved, onFieldErrors: showErrors }
    if (cycle) mutations.updateCycle(cycle.id, input, callbacks)
    else mutations.createCycle(input, callbacks)
  }

  const today = localDateKey(new Date())
  const options = [
    ...bikes.map((bike) => ({
      ...bikeOption(bike),
      id: equipmentValue('bike', bike.id),
      label: equipmentOptionLabel(bike, today, t),
    })),
    ...gadgets.map((gadget) => ({
      ...gadgetOption(gadget),
      id: equipmentValue('gadget', gadget.id),
      label: equipmentOptionLabel(gadget, today, t),
    })),
  ]

  return (
    <FormDialog
      open={!hidden}
      onOpenChange={(open) => !open && onClose()}
      title={t(cycle ? 'garage.maintenance.editTitle' : 'garage.maintenance.addTitle')}
      submitLabel={t('form.save')}
      busy={mutations.isSaving}
      onSubmit={submit}
      size="xl"
      fullScreenOnPhone
      footerStart={
        cycle && (
          <Button
            variant="outline"
            colorPalette="red"
            disabled={mutations.isSaving}
            onClick={onDelete}
          >
            {t('garage.actions.delete')}
          </Button>
        )
      }
    >
      <Box ref={bodyRef}>
        <FormSection title={t('garage.form.sections.interval')}>
          <Field.Root required invalid={!!errors.name}>
            <Field.Label>{t('garage.fields.name')}</Field.Label>
            <Input
              value={values.name}
              onChange={(event) => change('name', event.target.value)}
              maxLength={inputLimit(MAX_CYCLE_NAME_LENGTH)}
            />
            <Field.ErrorText>{errors.name}</Field.ErrorText>
          </Field.Root>
          <EntityPickerField
            label={t('garage.fields.equipment')}
            value={values.equipment}
            onChange={(value) => change('equipment', value)}
            options={options}
            required
            error={errors.equipment}
          />
        </FormSection>
        <FormSection title={t('garage.form.sections.due')}>
          <Stack gap="2" role="group" aria-labelledby={intervalHintId}>
            <FormColumns columns={{ base: 1, sm: 2 }}>
              <NumberField
                label={t('garage.fields.intervalDistance')}
                unit={t('garage.distance.unit')}
                value={values.intervalDistance}
                onChange={(value) => change('intervalDistance', value)}
                error={errors.intervalDistance}
              />
              <NumberField
                label={t('garage.fields.intervalDays')}
                unit={t('garage.maintenance.daysUnit')}
                inputMode="numeric"
                value={values.intervalDays}
                onChange={(value) => change('intervalDays', value)}
                error={errors.intervalDays}
              />
            </FormColumns>
            <Text id={intervalHintId} textStyle="sm" color="fg.muted">
              {t('garage.maintenance.intervalHint')}
            </Text>
          </Stack>
          <FormColumns columns={{ base: 1, sm: 2 }}>
            <Field.Root invalid={!!errors.lastServiceDate}>
              <Field.Label>{t('garage.fields.lastServiceDate')}</Field.Label>
              <DateField
                label={t('garage.fields.lastServiceDate')}
                value={values.lastServiceDate}
                onChange={(value) => change('lastServiceDate', value)}
                invalid={!!errors.lastServiceDate}
                portalled={false}
                floating
              />
              <Field.ErrorText>{errors.lastServiceDate}</Field.ErrorText>
            </Field.Root>
          </FormColumns>
        </FormSection>
        <FormSection title={t('garage.form.sections.notes')}>
          <Field.Root invalid={!!errors.description}>
            <Field.Label>{t('garage.fields.description')}</Field.Label>
            <Textarea
              value={values.description}
              onChange={(event) => change('description', event.target.value)}
              maxLength={inputLimit(MAX_CYCLE_DESCRIPTION_LENGTH)}
            />
            <Field.ErrorText>{errors.description}</Field.ErrorText>
          </Field.Root>
        </FormSection>
      </Box>
    </FormDialog>
  )
}

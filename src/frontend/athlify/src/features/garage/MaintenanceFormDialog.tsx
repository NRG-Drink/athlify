import { Field, Input, Stack, Text, Textarea } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FormDialog } from '../../components/FormDialog'
import { SelectField } from '../../components/SelectField'
import { vehicleLabel } from '../../lib/equipment'
import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

type Vehicle = NonNullable<NonNullable<GaragePageQuery$data['vehicles']['nodes']>[number]>
type Gadget = NonNullable<NonNullable<GaragePageQuery$data['gadgets']['nodes']>[number]>
export type MaintenanceCycle = NonNullable<Vehicle['maintenanceCycles'][number]>

export interface MaintenanceFormValues {
  name: string
  vehicleId: string
  gadgetId: string
  intervalDistance: string
  intervalDays: string
  lastServiceDate: string
  description: string
}

interface MaintenanceFormDialogProps {
  cycle: MaintenanceCycle | null
  vehicles: readonly Vehicle[]
  gadgets: readonly Gadget[]
  busy: boolean
  onClose: () => void
  onSave: (values: MaintenanceFormValues) => void
}

const numberText = (value: number | null | undefined) => (value == null ? '' : String(value))

export function MaintenanceFormDialog({
  cycle,
  vehicles,
  gadgets,
  busy,
  onClose,
  onSave,
}: MaintenanceFormDialogProps) {
  const { t } = useTranslation()
  const [values, setValues] = useState<MaintenanceFormValues>(() => ({
    name: cycle?.name ?? '',
    vehicleId: cycle?.vehicle?.id ?? '',
    gadgetId: cycle?.gadget?.id ?? '',
    intervalDistance: numberText(cycle?.intervalDistance),
    intervalDays: numberText(cycle?.intervalDays),
    lastServiceDate: cycle?.lastServiceDate ?? '',
    description: cycle?.description ?? '',
  }))
  const [validationMessage, setValidationMessage] = useState<string | null>(null)

  const submit = () => {
    if (!values.name.trim()) {
      setValidationMessage(t('garage.validation.nameRequired'))
      return
    }
    if (!values.vehicleId && !values.gadgetId) {
      setValidationMessage(t('garage.validation.equipmentRequired'))
      return
    }

    setValidationMessage(null)
    onSave(values)
  }

  const setText = (key: keyof MaintenanceFormValues, value: string) => {
    setValidationMessage(null)
    setValues((current) => ({ ...current, [key]: value }))
  }

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t(cycle ? 'garage.maintenance.editTitle' : 'garage.maintenance.addTitle')}
      submitLabel={t('form.save')}
      busy={busy}
      onSubmit={submit}
      size="lg"
    >
      <Stack gap="4">
        <Field.Root required>
          <Field.Label>{t('garage.fields.name')}</Field.Label>
          <Input
            value={values.name}
            onChange={(event) => setText('name', event.target.value)}
            maxLength={100}
          />
        </Field.Root>
        <SelectField
          label={t('garage.fields.equipment')}
          value={
            values.vehicleId
              ? `vehicle:${values.vehicleId}`
              : values.gadgetId
                ? `gadget:${values.gadgetId}`
                : ''
          }
          onChange={(value) => {
            setValidationMessage(null)
            const [kind, id] = value?.split(':') ?? ['', '']
            setValues((current) => ({
              ...current,
              vehicleId: kind === 'vehicle' ? id : '',
              gadgetId: kind === 'gadget' ? id : '',
            }))
          }}
          options={[
            ...vehicles.map((vehicle) => ({
              id: `vehicle:${vehicle.id}`,
              label: vehicleLabel(vehicle),
            })),
            ...gadgets.map((gadget) => ({
              id: `gadget:${gadget.id}`,
              label: vehicleLabel(gadget),
            })),
          ]}
        />
        <Field.Root>
          <Field.Label>{t('garage.fields.intervalDistance')}</Field.Label>
          <Input
            type="number"
            min="0"
            step="0.1"
            value={values.intervalDistance}
            onChange={(event) => setText('intervalDistance', event.target.value)}
          />
        </Field.Root>
        <Field.Root>
          <Field.Label>{t('garage.fields.intervalDays')}</Field.Label>
          <Input
            type="number"
            min="0"
            step="1"
            value={values.intervalDays}
            onChange={(event) => setText('intervalDays', event.target.value)}
          />
        </Field.Root>
        <Field.Root>
          <Field.Label>{t('garage.fields.lastServiceDate')}</Field.Label>
          <Input
            type="date"
            value={values.lastServiceDate}
            onChange={(event) => setText('lastServiceDate', event.target.value)}
          />
        </Field.Root>
        <Field.Root>
          <Field.Label>{t('garage.fields.description')}</Field.Label>
          <Textarea
            value={values.description}
            onChange={(event) => setText('description', event.target.value)}
          />
        </Field.Root>
        {validationMessage && (
          <Text role="alert" color="fg">
            {validationMessage}
          </Text>
        )}
      </Stack>
    </FormDialog>
  )
}

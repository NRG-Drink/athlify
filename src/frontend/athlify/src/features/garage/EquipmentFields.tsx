import { Collapsible, Field, Input, SimpleGrid, Stack, Textarea } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { DateField } from '../../components/DateField'
import { FoldIndicator } from '../../components/FoldIndicator'
import { NumberField } from '../../components/NumberField'
import { inputLimit } from '../../lib/formValues'
import {
  MAX_EQUIPMENT_DESCRIPTION_LENGTH,
  MAX_EQUIPMENT_NAME_LENGTH,
  type EquipmentErrors,
  type EquipmentField,
  type EquipmentFormValues,
} from './equipmentValues'

interface EquipmentFieldsProps {
  values: EquipmentFormValues
  errors: EquipmentErrors
  onChange: (field: EquipmentField, value: string) => void
  /** Fields of one equipment kind, shown between the nickname and the fold. */
  children: ReactNode
  /** Helper texts of the two dates, for equipment whose dates change what is calculated. */
  dateHints?: { purchaseDate: string; deactivationDate: string }
  detailsOpen: boolean
  /** A new value remounts the fold, so it is open before the first invalid field gets the focus. */
  detailsRevision: number
  onDetailsOpenChange: (open: boolean) => void
}

export function EquipmentFields({
  values,
  errors,
  onChange,
  children,
  dateHints,
  detailsOpen,
  detailsRevision,
  onDetailsOpenChange,
}: EquipmentFieldsProps) {
  const { t } = useTranslation()

  const nameField = (field: 'brand' | 'model' | 'nickname', required: boolean) => (
    <Field.Root required={required} invalid={!!errors[field]}>
      <Field.Label>{t(`garage.fields.${field}`)}</Field.Label>
      <Input
        maxLength={inputLimit(MAX_EQUIPMENT_NAME_LENGTH)}
        value={values[field]}
        onChange={(event) => onChange(field, event.target.value)}
      />
      <Field.ErrorText>{errors[field]}</Field.ErrorText>
    </Field.Root>
  )

  const dateField = (field: 'purchaseDate' | 'deactivationDate') => (
    <Field.Root invalid={!!errors[field]}>
      <Field.Label>{t(`garage.fields.${field}`)}</Field.Label>
      <DateField
        label={t(`garage.fields.${field}`)}
        value={values[field]}
        onChange={(value) => onChange(field, value)}
        invalid={!!errors[field]}
        portalled={false}
        floating
      />
      {dateHints && <Field.HelperText>{dateHints[field]}</Field.HelperText>}
      <Field.ErrorText>{errors[field]}</Field.ErrorText>
    </Field.Root>
  )

  return (
    <>
      {nameField('brand', true)}
      {nameField('model', true)}
      {nameField('nickname', false)}
      {children}
      <Collapsible.Root
        key={detailsRevision}
        open={detailsOpen}
        onOpenChange={(details) => onDetailsOpenChange(details.open)}
      >
        <Collapsible.Trigger display="flex" gap="2" alignItems="center" fontWeight="semibold">
          <FoldIndicator />
          {t('garage.form.moreDetails')}
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Stack gap="4" pt="4">
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
              {dateField('purchaseDate')}
              {dateField('deactivationDate')}
            </SimpleGrid>
            <NumberField
              label={t('garage.fields.price')}
              value={values.price}
              onChange={(value) => onChange('price', value)}
              error={errors.price}
            />
            <Field.Root invalid={!!errors.description}>
              <Field.Label>{t('garage.fields.description')}</Field.Label>
              <Textarea
                maxLength={inputLimit(MAX_EQUIPMENT_DESCRIPTION_LENGTH)}
                value={values.description}
                onChange={(event) => onChange('description', event.target.value)}
              />
              <Field.ErrorText>{errors.description}</Field.ErrorText>
            </Field.Root>
          </Stack>
        </Collapsible.Content>
      </Collapsible.Root>
    </>
  )
}

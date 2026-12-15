import { Field, HStack, Input, Textarea } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { DateField } from '../../components/DateField'
import { FieldInfo } from '../../components/FieldInfo'
import { FormColumns } from '../../components/FormColumns'
import { FormSection } from '../../components/FormSection'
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
  /** The title of the first section, which names the kind of equipment. */
  title: string
  values: EquipmentFormValues
  errors: EquipmentErrors
  onChange: (field: EquipmentField, value: string) => void
  /** Sections of one equipment kind, shown after the names. */
  children: ReactNode
  /** Hints of the two dates, for equipment whose dates change what is calculated. */
  dateHints?: { purchaseDate: string; deactivationDate: string }
}

export function EquipmentFields({
  title,
  values,
  errors,
  onChange,
  children,
  dateHints,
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
      <HStack gap="1">
        <Field.Label>{t(`garage.fields.${field}`)}</Field.Label>
        {dateHints && <FieldInfo field={t(`garage.fields.${field}`)} text={dateHints[field]} />}
      </HStack>
      <DateField
        label={t(`garage.fields.${field}`)}
        value={values[field]}
        onChange={(value) => onChange(field, value)}
        invalid={!!errors[field]}
        portalled={false}
        floating
      />
      {dateHints && <Field.HelperText srOnly>{dateHints[field]}</Field.HelperText>}
      <Field.ErrorText>{errors[field]}</Field.ErrorText>
    </Field.Root>
  )

  return (
    <>
      <FormSection title={title}>
        <FormColumns columns={{ base: 1, sm: 2 }}>
          {nameField('brand', true)}
          {nameField('model', true)}
        </FormColumns>
        {nameField('nickname', false)}
      </FormSection>
      {children}
      <FormSection title={t('garage.form.sections.ownership')}>
        <FormColumns columns={{ base: 1, sm: 3 }}>
          {dateField('purchaseDate')}
          {dateField('deactivationDate')}
          <NumberField
            label={t('garage.fields.price')}
            value={values.price}
            onChange={(value) => onChange('price', value)}
            error={errors.price}
          />
        </FormColumns>
      </FormSection>
      <FormSection title={t('garage.form.sections.notes')}>
        <Field.Root invalid={!!errors.description}>
          <Field.Label>{t('garage.fields.description')}</Field.Label>
          <Textarea
            maxLength={inputLimit(MAX_EQUIPMENT_DESCRIPTION_LENGTH)}
            value={values.description}
            onChange={(event) => onChange('description', event.target.value)}
          />
          <Field.ErrorText>{errors.description}</Field.ErrorText>
        </Field.Root>
      </FormSection>
    </>
  )
}

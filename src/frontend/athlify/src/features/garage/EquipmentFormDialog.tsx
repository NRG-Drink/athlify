import { Box, Button, Text } from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EntityPickerField } from '../../components/entity-picker/EntityPickerField'
import { FormColumns } from '../../components/FormColumns'
import { FormDialog } from '../../components/FormDialog'
import { FormSection } from '../../components/FormSection'
import { ManageTagsAndTypesLink } from '../../components/ManageTagsAndTypesLink'
import { useCreateTag } from '../../hooks/useCreateTag'
import { useFocusFirstInvalid } from '../../hooks/useFocusFirstInvalid'
import { equipmentOptionLabel, equipmentLabel } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'
import { EquipmentFields } from './EquipmentFields'
import {
  toEquipmentInput,
  toEquipmentValues,
  validateEquipment,
  type EquipmentErrors,
  type EquipmentField,
  type EquipmentFormValues,
} from './equipmentValues'
import { PhotoField, type PhotoChange } from './PhotoField'
import type { Gadget, Bike } from './garageTypes'
import { useGarageMutations } from './useGarageMutations'
import {
  bikeOption,
  createdTagVisual,
  gadgetOption,
  selectionOptions,
  tagOption,
} from '../activities/activityPickerOptions'
import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

export type EquipmentDialog =
  { kind: 'bike'; item: Bike | null } | { kind: 'gadget'; item: Gadget | null }

export type SavedEquipment = ({ kind: 'bike'; uid: string } & PhotoChange) | { kind: 'gadget' }

interface EquipmentFormDialogProps {
  dialog: EquipmentDialog
  /** Hidden while the delete is being confirmed; the input is kept. */
  hidden: boolean
  bikes: readonly Bike[]
  hasMoreBikes: boolean
  gadgets: readonly Gadget[]
  hasMoreGadgets: boolean
  tags: GaragePageQuery$data['tags']
  onClose: () => void
  /** Asks to delete the edited item. */
  onDelete: () => void
  /** The server confirmed the save. */
  onSaved: (saved: SavedEquipment) => void
}

const titleKeys = {
  bike: { add: 'garage.bicycles.addTitle', edit: 'garage.bicycles.editTitle' },
  gadget: { add: 'garage.gadgets.addTitle', edit: 'garage.gadgets.editTitle' },
}

export function EquipmentFormDialog({
  dialog,
  hidden,
  bikes,
  hasMoreBikes,
  gadgets,
  hasMoreGadgets,
  tags,
  onClose,
  onDelete,
  onSaved,
}: EquipmentFormDialogProps) {
  const { t } = useTranslation()
  const mutations = useGarageMutations()
  const { createTag, isCreating } = useCreateTag(tags?.__id)
  const [values, setValues] = useState<EquipmentFormValues>(() => toEquipmentValues(dialog.item))
  const [bikeIds, setBikeIds] = useState<string[]>(() =>
    dialog.kind === 'gadget' ? (dialog.item?.bikes.map((bike) => bike.id) ?? []) : [],
  )
  const [gadgetIds, setGadgetIds] = useState<string[]>(() =>
    dialog.kind === 'bike' ? (dialog.item?.gadgets?.map((gadget) => gadget.id) ?? []) : [],
  )
  const [photo, setPhoto] = useState<PhotoChange>({ photoFile: null, removePhoto: false })
  const [errors, setErrors] = useState<EquipmentErrors>({})
  const [rejected, setRejected] = useState<EquipmentErrors>({})
  const bodyRef = useRef<HTMLDivElement>(null)
  useFocusFirstInvalid(bodyRef, rejected)

  const showErrors = (found: EquipmentErrors) => {
    setErrors(found)
    setRejected(found)
  }

  const change = (field: EquipmentField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current, [field]: undefined }
      if (field === 'purchaseDate') next.deactivationDate = undefined
      return next
    })
  }

  const submit = () => {
    const found = validateEquipment(values, t)
    showErrors(found)
    if (Object.keys(found).length > 0) return
    const input = toEquipmentInput(values)
    mutations.saveEquipment(
      { kind: dialog.kind, id: dialog.item?.id ?? null, input, bikeIds, gadgetIds },
      {
        onSuccess: (uid) =>
          onSaved(dialog.kind === 'bike' ? { kind: 'bike', uid, ...photo } : { kind: 'gadget' }),
        onFieldErrors: showErrors,
      },
    )
  }

  const today = localDateKey(new Date())
  const gadgetOptions = selectionOptions(
    gadgets,
    dialog.kind === 'bike' ? (dialog.item?.gadgets ?? []) : [],
    (gadget) => ({ ...gadgetOption(gadget), label: equipmentOptionLabel(gadget, today, t) }),
  )
  const title = t(titleKeys[dialog.kind][dialog.item ? 'edit' : 'add'])

  return (
    <FormDialog
      open={!hidden}
      onOpenChange={(open) => !open && onClose()}
      title={title}
      submitLabel={t('form.save')}
      busy={mutations.isSaving}
      onSubmit={submit}
      size="xl"
      fullScreenOnPhone
      footerStart={
        dialog.item && (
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
        <EquipmentFields
          title={t(`garage.form.sections.${dialog.kind}`)}
          values={values}
          errors={errors}
          onChange={change}
          dateHints={
            dialog.kind === 'gadget'
              ? {
                  purchaseDate: t('garage.form.purchaseDateRideHint'),
                  deactivationDate: t('garage.form.deactivationDateRideHint'),
                }
              : undefined
          }
        >
          {dialog.kind === 'bike' && (
            <FormSection title={t('garage.form.sections.photo')}>
              <PhotoField
                value={photo}
                onChange={setPhoto}
                uid={dialog.item?.uid}
                hasPhoto={dialog.item?.hasPhoto ?? false}
                name={dialog.item ? equipmentLabel(dialog.item) : title}
              />
            </FormSection>
          )}
          <FormSection title={t('garage.form.sections.assignment')}>
            <FormColumns columns={{ base: 1, md: 2 }}>
              {dialog.kind === 'bike' &&
                (gadgetOptions.length === 0 ? (
                  <Text textStyle="sm" color="fg.muted">
                    {t('garage.form.noGadgets')}
                  </Text>
                ) : (
                  <EntityPickerField
                    multiple
                    chips
                    label={t('garage.fields.gadgets')}
                    options={gadgetOptions}
                    value={gadgetIds}
                    onChange={setGadgetIds}
                    hasMore={hasMoreGadgets}
                  />
                ))}
              {dialog.kind === 'gadget' &&
                (bikes.length === 0 ? (
                  <Text textStyle="sm" color="fg.muted">
                    {t('garage.form.noBicycles')}
                  </Text>
                ) : (
                  <EntityPickerField
                    multiple
                    chips
                    label={t('garage.fields.mountedOn')}
                    options={bikes.map((bike) => ({
                      ...bikeOption(bike),
                      id: bike.id,
                      label: equipmentOptionLabel(bike, today, t),
                    }))}
                    value={bikeIds}
                    onChange={setBikeIds}
                    hasMore={hasMoreBikes}
                  />
                ))}
              <EntityPickerField
                multiple
                chips
                label={t('garage.fields.tags')}
                options={(tags?.nodes ?? []).map((tag) => ({ id: tag.id, ...tagOption(tag) }))}
                value={values.tagIds}
                onChange={(tagIds) => setValues((current) => ({ ...current, tagIds }))}
                hasMore={tags?.pageInfo.hasNextPage ?? false}
                onCreate={createTag}
                isCreating={isCreating}
                createdVisual={createdTagVisual}
                footer={<ManageTagsAndTypesLink />}
              />
            </FormColumns>
          </FormSection>
        </EquipmentFields>
      </Box>
    </FormDialog>
  )
}

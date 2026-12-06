import { Stack, Text } from '@chakra-ui/react'
import { useRef, useState, type SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'
import { Checklist } from '../../components/Checklist'
import { FormDialog } from '../../components/FormDialog'
import { useCreateTag } from '../../hooks/useCreateTag'
import { useFocusFirstInvalid } from '../../hooks/useFocusFirstInvalid'
import { equipmentOptionLabel, bikeLabel } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'
import { EquipmentFields } from './EquipmentFields'
import {
  DETAIL_FIELDS,
  toEquipmentInput,
  toEquipmentValues,
  validateEquipment,
  type EquipmentErrors,
  type EquipmentField,
  type EquipmentFormValues,
} from './equipmentValues'
import { PhotoField, type PhotoChange } from './PhotoField'
import { TagPicker } from './TagPicker'
import type { Gadget, Bike } from './garageTypes'
import { useGarageMutations } from './useGarageMutations'
import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

export type EquipmentDialog =
  { kind: 'bike'; item: Bike | null } | { kind: 'gadget'; item: Gadget | null }

export type SavedEquipment = ({ kind: 'bike'; uid: string } & PhotoChange) | { kind: 'gadget' }

interface EquipmentFormDialogProps {
  dialog: EquipmentDialog
  bikes: readonly Bike[]
  hasMoreBikes: boolean
  tags: GaragePageQuery$data['tags']
  onClose: () => void
  /** The server confirmed the save. */
  onSaved: (saved: SavedEquipment) => void
}

const titleKeys = {
  bike: { add: 'garage.bicycles.addTitle', edit: 'garage.bicycles.editTitle' },
  gadget: { add: 'garage.gadgets.addTitle', edit: 'garage.gadgets.editTitle' },
}

export function EquipmentFormDialog({
  dialog,
  bikes,
  hasMoreBikes,
  tags,
  onClose,
  onSaved,
}: EquipmentFormDialogProps) {
  const { t } = useTranslation()
  const mutations = useGarageMutations()
  const { createTag, isCreating } = useCreateTag(tags?.__id)
  const [values, setValues] = useState<EquipmentFormValues>(() => toEquipmentValues(dialog.item))
  const [bikeIds, setBikeIds] = useState<string[]>(() =>
    dialog.kind === 'gadget' ? (dialog.item?.bikes.map((bike) => bike.id) ?? []) : [],
  )
  const [photo, setPhoto] = useState<PhotoChange>({ photoFile: null, removePhoto: false })
  const [errors, setErrors] = useState<EquipmentErrors>({})
  const [details, setDetails] = useState(() => ({
    open: DETAIL_FIELDS.some((field) => values[field] !== ''),
    revision: 0,
  }))
  const [rejected, setRejected] = useState<EquipmentErrors>({})
  const bodyRef = useRef<HTMLDivElement>(null)
  useFocusFirstInvalid(bodyRef, rejected)

  const showErrors = (found: EquipmentErrors) => {
    if (DETAIL_FIELDS.some((field) => found[field]))
      setDetails((current) =>
        current.open ? current : { open: true, revision: current.revision + 1 },
      )
    setErrors(found)
    setRejected(found)
  }

  const setTagIds = (update: SetStateAction<string[]>) =>
    setValues((current) => ({
      ...current,
      tagIds: typeof update === 'function' ? update(current.tagIds) : update,
    }))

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
    if (dialog.kind === 'bike') {
      const callbacks = {
        onSuccess: (uid: string) => onSaved({ kind: 'bike', uid, ...photo }),
        onFieldErrors: showErrors,
      }
      if (dialog.item) mutations.updateBike(dialog.item.id, input, callbacks)
      else mutations.createBike(input, callbacks)
      return
    }
    const gadget = { ...input, bikeIds }
    const callbacks = { onSuccess: () => onSaved({ kind: 'gadget' }), onFieldErrors: showErrors }
    if (dialog.item) mutations.updateGadget(dialog.item.id, gadget, callbacks)
    else mutations.createGadget(gadget, callbacks)
  }

  const today = localDateKey(new Date())
  const title = t(titleKeys[dialog.kind][dialog.item ? 'edit' : 'add'])

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={title}
      submitLabel={t('form.save')}
      busy={mutations.isSaving}
      onSubmit={submit}
      size="lg"
    >
      <Stack ref={bodyRef} gap="4">
        {dialog.kind === 'bike' && (
          <PhotoField
            value={photo}
            onChange={setPhoto}
            hasPhoto={dialog.item?.hasPhoto ?? false}
            name={dialog.item ? bikeLabel(dialog.item) : title}
          />
        )}
        <EquipmentFields
          values={values}
          errors={errors}
          onChange={change}
          detailsOpen={details.open}
          detailsRevision={details.revision}
          onDetailsOpenChange={(open) => setDetails((current) => ({ ...current, open }))}
          dateHints={
            dialog.kind === 'gadget'
              ? {
                  purchaseDate: t('garage.form.purchaseDateRideHint'),
                  deactivationDate: t('garage.form.deactivationDateRideHint'),
                }
              : undefined
          }
        >
          {dialog.kind === 'gadget' &&
            (bikes.length === 0 ? (
              <Text textStyle="sm" color="fg.muted">
                {t('garage.form.noBicycles')}
              </Text>
            ) : (
              <Checklist
                label={t('garage.fields.mountedOn')}
                showLabel
                options={bikes.map((bike) => ({
                  id: bike.id,
                  label: equipmentOptionLabel(bike, today, t),
                }))}
                value={bikeIds}
                onChange={setBikeIds}
                searchable={bikes.length > 8}
                hasMore={hasMoreBikes}
              />
            ))}
          <TagPicker
            options={(tags?.nodes ?? []).map((tag) => ({ id: tag.id, label: tag.name }))}
            value={values.tagIds}
            hasMore={tags?.pageInfo.hasNextPage ?? false}
            isCreating={isCreating}
            onChange={setTagIds}
            onCreate={createTag}
          />
        </EquipmentFields>
      </Stack>
    </FormDialog>
  )
}

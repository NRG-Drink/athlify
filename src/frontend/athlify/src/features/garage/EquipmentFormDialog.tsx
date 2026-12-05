import { Stack, Text } from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Checklist } from '../../components/Checklist'
import { FormDialog } from '../../components/FormDialog'
import { useCreateTag } from '../../hooks/useCreateTag'
import { useFocusFirstInvalid } from '../../hooks/useFocusFirstInvalid'
import { isDeactivated, vehicleLabel } from '../../lib/equipment'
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
import { useGarageMutations } from './useGarageMutations'
import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

type Vehicle = NonNullable<NonNullable<GaragePageQuery$data['vehicles']['nodes']>[number]>
type Gadget = NonNullable<NonNullable<GaragePageQuery$data['gadgets']['nodes']>[number]>

export type EquipmentDialog =
  { kind: 'vehicle'; item: Vehicle | null } | { kind: 'gadget'; item: Gadget | null }

export type SavedEquipment = ({ kind: 'vehicle'; uid: string } & PhotoChange) | { kind: 'gadget' }

interface EquipmentFormDialogProps {
  dialog: EquipmentDialog
  vehicles: readonly Vehicle[]
  hasMoreVehicles: boolean
  tags: GaragePageQuery$data['tags']
  onClose: () => void
  /** The server confirmed the save. */
  onSaved: (saved: SavedEquipment) => void
}

const titleKeys = {
  vehicle: { add: 'garage.bicycles.addTitle', edit: 'garage.bicycles.editTitle' },
  gadget: { add: 'garage.gadgets.addTitle', edit: 'garage.gadgets.editTitle' },
}

export function EquipmentFormDialog({
  dialog,
  vehicles,
  hasMoreVehicles,
  tags,
  onClose,
  onSaved,
}: EquipmentFormDialogProps) {
  const { t } = useTranslation()
  const mutations = useGarageMutations()
  const { createTag, isCreating } = useCreateTag(tags?.__id)
  const [values, setValues] = useState<EquipmentFormValues>(() => toEquipmentValues(dialog.item))
  const [vehicleIds, setVehicleIds] = useState<string[]>(() =>
    dialog.kind === 'gadget' ? (dialog.item?.vehicles.map((vehicle) => vehicle.id) ?? []) : [],
  )
  const [photo, setPhoto] = useState<PhotoChange>({ photoFile: null, removePhoto: false })
  const [errors, setErrors] = useState<EquipmentErrors>({})
  const [details, setDetails] = useState(() => ({
    open: DETAIL_FIELDS.some((field) => toEquipmentValues(dialog.item)[field] !== ''),
    revision: 0,
  }))
  const bodyRef = useRef<HTMLDivElement>(null)
  useFocusFirstInvalid(bodyRef, errors)

  const showErrors = (found: EquipmentErrors) => {
    if (DETAIL_FIELDS.some((field) => found[field]))
      setDetails((current) =>
        current.open ? current : { open: true, revision: current.revision + 1 },
      )
    setErrors(found)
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
    const onFieldErrors = showErrors
    if (dialog.kind === 'vehicle') {
      const onSuccess = (uid: string) => onSaved({ kind: 'vehicle', uid, ...photo })
      if (dialog.item) mutations.updateVehicle(dialog.item.id, input, { onSuccess, onFieldErrors })
      else mutations.createVehicle(input, { onSuccess, onFieldErrors })
      return
    }
    const gadget = { ...input, vehicleIds }
    const onSuccess = () => onSaved({ kind: 'gadget' })
    if (dialog.item) mutations.updateGadget(dialog.item.id, gadget, { onSuccess, onFieldErrors })
    else mutations.createGadget(gadget, { onSuccess, onFieldErrors })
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
        {dialog.kind === 'vehicle' && (
          <PhotoField
            value={photo}
            onChange={setPhoto}
            hasPhoto={dialog.item?.hasPhoto ?? false}
            name={dialog.item ? vehicleLabel(dialog.item) : title}
          />
        )}
        <EquipmentFields
          values={values}
          errors={errors}
          onChange={change}
          detailsOpen={details.open}
          detailsRevision={details.revision}
          onDetailsOpenChange={(open) => setDetails((current) => ({ ...current, open }))}
        >
          {dialog.kind === 'gadget' &&
            (vehicles.length === 0 ? (
              <Text textStyle="sm" color="fg.muted">
                {t('garage.form.noBicycles')}
              </Text>
            ) : (
              <Stack gap="2">
                <Text textStyle="sm" fontWeight="medium">
                  {t('garage.fields.mountedOn')}
                </Text>
                <Checklist
                  label={t('garage.fields.mountedOn')}
                  options={vehicles.map((vehicle) => ({
                    id: vehicle.id,
                    label: isDeactivated(vehicle, today)
                      ? t('garage.form.deactivatedOption', { name: vehicleLabel(vehicle) })
                      : vehicleLabel(vehicle),
                  }))}
                  value={vehicleIds}
                  onChange={setVehicleIds}
                  searchable={vehicles.length > 8}
                  hasMore={hasMoreVehicles}
                />
              </Stack>
            ))}
          <TagPicker
            options={(tags?.nodes ?? []).map((tag) => ({ id: tag.id, label: tag.name }))}
            value={values.tagIds}
            hasMore={tags?.pageInfo.hasNextPage ?? false}
            isCreating={isCreating}
            onChange={(tagIds) => setValues((current) => ({ ...current, tagIds }))}
            onSelect={(tagId) =>
              setValues((current) => ({
                ...current,
                tagIds: [...new Set([...current.tagIds, tagId])],
              }))
            }
            onCreate={createTag}
          />
        </EquipmentFields>
      </Stack>
    </FormDialog>
  )
}

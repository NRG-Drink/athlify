import { Button, Checkbox, Field, Image, Input, Stack, Text, Textarea } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FormDialog } from '../../components/FormDialog'
import { SelectField } from '../../components/SelectField'
import type { GaragePageQuery$data } from './__generated__/GaragePageQuery.graphql'

type Vehicle = NonNullable<NonNullable<GaragePageQuery$data['vehicles']['nodes']>[number]>
type Gadget = NonNullable<NonNullable<GaragePageQuery$data['gadgets']['nodes']>[number]>
type MaintenanceCycle = NonNullable<Vehicle['maintenanceCycles'][number]>

export type GarageDialog =
  | { kind: 'vehicle'; item: Vehicle | null }
  | { kind: 'gadget'; item: Gadget | null }
  | { kind: 'maintenance'; item: MaintenanceCycle | null }

export type GarageFormValues =
  | {
      kind: 'vehicle'
      brand: string
      model: string
      nickname: string
      purchaseDate: string
      description: string
      deactivationDate: string
      price: string
      tagIds: string[]
      photoFile: File | null
      removePhoto: boolean
    }
  | {
      kind: 'gadget'
      brand: string
      model: string
      nickname: string
      purchaseDate: string
      description: string
      deactivationDate: string
      price: string
      tagIds: string[]
      vehicleIds: string[]
    }
  | {
      kind: 'maintenance'
      name: string
      vehicleId: string
      gadgetId: string
      intervalDistance: string
      intervalDays: string
      lastServiceDate: string
      description: string
    }

interface GarageFormDialogProps {
  dialog: GarageDialog
  vehicles: readonly Vehicle[]
  gadgets: readonly Gadget[]
  busy: boolean
  onClose: () => void
  onSave: (values: GarageFormValues) => void
}

const equipmentValues = (item: Vehicle | Gadget | null) => ({
  brand: item?.brand ?? '',
  model: item?.model ?? '',
  nickname: item?.nickname ?? '',
  purchaseDate: item?.purchaseDate ?? '',
  description: item?.description ?? '',
  deactivationDate: item?.deactivationDate ?? '',
  price: item?.price === null || item?.price === undefined ? '' : String(item.price),
  tagIds: item?.tags.map((tag) => tag.id) ?? [],
})

export function GarageFormDialog({
  dialog,
  vehicles,
  gadgets,
  busy,
  onClose,
  onSave,
}: GarageFormDialogProps) {
  const { t } = useTranslation()
  const [values, setValues] = useState<GarageFormValues>(() => {
    if (dialog.kind === 'vehicle') {
      return {
        kind: 'vehicle',
        ...equipmentValues(dialog.item),
        photoFile: null,
        removePhoto: false,
      }
    }
    if (dialog.kind === 'gadget') {
      return {
        kind: 'gadget',
        ...equipmentValues(dialog.item),
        vehicleIds: dialog.item?.vehicles.map((vehicle) => vehicle.id) ?? [],
      }
    }
    return {
      kind: 'maintenance',
      name: dialog.item?.name ?? '',
      vehicleId: dialog.item?.vehicle?.id ?? '',
      gadgetId: dialog.item?.gadget?.id ?? '',
      intervalDistance:
        dialog.item?.intervalDistance === null || dialog.item?.intervalDistance === undefined
          ? ''
          : String(dialog.item.intervalDistance),
      intervalDays:
        dialog.item?.intervalDays === null || dialog.item?.intervalDays === undefined
          ? ''
          : String(dialog.item.intervalDays),
      lastServiceDate: dialog.item?.lastServiceDate ?? '',
      description: dialog.item?.description ?? '',
    }
  })
  const [validationMessage, setValidationMessage] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const photoFile = values.kind === 'vehicle' ? values.photoFile : null

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    }
  }, [])

  const setPhotoFile = (file: File | null) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    previewUrlRef.current = file ? URL.createObjectURL(file) : null
    setPreview(file && previewUrlRef.current ? { file, url: previewUrlRef.current } : null)
    setValues((current) =>
      current.kind === 'vehicle'
        ? { ...current, photoFile: file, removePhoto: false }
        : current,
    )
  }

  const titleKey =
    dialog.kind === 'maintenance'
      ? dialog.item
        ? 'garage.maintenance.editTitle'
        : 'garage.maintenance.addTitle'
      : dialog.kind === 'vehicle'
        ? dialog.item
          ? 'garage.bicycles.editTitle'
          : 'garage.bicycles.addTitle'
        : dialog.item
          ? 'garage.gadgets.editTitle'
          : 'garage.gadgets.addTitle'

  const submit = () => {
    if (values.kind === 'maintenance' && !values.name.trim()) {
      setValidationMessage(t('garage.validation.nameRequired'))
      return
    }
    if (values.kind !== 'maintenance' && (!values.brand.trim() || !values.model.trim())) {
      setValidationMessage(t('garage.validation.brandAndModelRequired'))
      return
    }
    if (values.kind === 'maintenance' && !values.vehicleId && !values.gadgetId) {
      setValidationMessage(t('garage.validation.equipmentRequired'))
      return
    }

    setValidationMessage(null)
    onSave(values)
  }

  const setText = (key: string, value: string) => {
    setValidationMessage(null)
    setValues((current) => ({ ...current, [key]: value }))
  }

  const title = t(titleKey)
  const itemName =
    dialog.kind === 'maintenance'
      ? dialog.item?.name
      : dialog.item?.nickname || [dialog.item?.brand, dialog.item?.model].filter(Boolean).join(' ')

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={title}
      submitLabel={t('form.save')}
      busy={busy}
      onSubmit={submit}
      size="lg"
    >
      <Stack gap="4">
        {values.kind === 'maintenance' ? (
          <>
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
              value={values.vehicleId ? `vehicle:${values.vehicleId}` : values.gadgetId ? `gadget:${values.gadgetId}` : ''}
              onChange={(value) => {
                setValidationMessage(null)
                const [kind, id] = value?.split(':') ?? ['', '']
                setValues((current) =>
                  current.kind === 'maintenance'
                    ? {
                        ...current,
                        vehicleId: kind === 'vehicle' ? id : '',
                        gadgetId: kind === 'gadget' ? id : '',
                      }
                    : current,
                )
              }}
              options={[
                ...vehicles.map((vehicle) => ({
                  id: `vehicle:${vehicle.id}`,
                  label: vehicle.nickname || `${vehicle.brand} ${vehicle.model}`,
                })),
                ...gadgets.map((gadget) => ({
                  id: `gadget:${gadget.id}`,
                  label: gadget.nickname || `${gadget.brand} ${gadget.model}`,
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
          </>
        ) : (
          <>
            <Field.Root required>
              <Field.Label>{t('garage.fields.brand')}</Field.Label>
              <Input
                value={values.brand}
                onChange={(event) => setText('brand', event.target.value)}
                maxLength={100}
              />
            </Field.Root>
            <Field.Root required>
              <Field.Label>{t('garage.fields.model')}</Field.Label>
              <Input
                value={values.model}
                onChange={(event) => setText('model', event.target.value)}
                maxLength={100}
              />
            </Field.Root>
            <Field.Root>
              <Field.Label>{t('garage.fields.nickname')}</Field.Label>
              <Input
                value={values.nickname}
                onChange={(event) => setText('nickname', event.target.value)}
                maxLength={100}
              />
            </Field.Root>
            <Field.Root>
              <Field.Label>{t('garage.fields.purchaseDate')}</Field.Label>
              <Input
                type="date"
                value={values.purchaseDate}
                onChange={(event) => setText('purchaseDate', event.target.value)}
              />
            </Field.Root>
            <Field.Root>
              <Field.Label>{t('garage.fields.deactivationDate')}</Field.Label>
              <Input
                type="date"
                value={values.deactivationDate}
                onChange={(event) => setText('deactivationDate', event.target.value)}
              />
            </Field.Root>
            <Field.Root>
              <Field.Label>{t('garage.fields.price')}</Field.Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={values.price}
                onChange={(event) => setText('price', event.target.value)}
              />
            </Field.Root>
            <Field.Root>
              <Field.Label>{t('garage.fields.description')}</Field.Label>
              <Textarea
                value={values.description}
                onChange={(event) => setText('description', event.target.value)}
              />
            </Field.Root>
            {values.kind === 'gadget' && (
              <Field.Root>
                <Field.Label>{t('garage.fields.mountedOn')}</Field.Label>
                {vehicles.map((vehicle) => {
                  const label = vehicle.nickname || `${vehicle.brand} ${vehicle.model}`
                  return (
                    <Checkbox.Root
                      key={vehicle.id}
                      checked={values.vehicleIds.includes(vehicle.id)}
                      onCheckedChange={({ checked }) =>
                        setValues((current) =>
                          current.kind === 'gadget'
                            ? {
                                ...current,
                                vehicleIds: checked
                                  ? [...current.vehicleIds, vehicle.id]
                                  : current.vehicleIds.filter((id) => id !== vehicle.id),
                              }
                            : current,
                        )
                      }
                    >
                      <Checkbox.HiddenInput />
                      <Checkbox.Control />
                      <Checkbox.Label>{label}</Checkbox.Label>
                    </Checkbox.Root>
                  )
                })}
              </Field.Root>
            )}
            {values.kind === 'vehicle' && (
              <Field.Root>
                <Field.Label>{t('garage.photo.choose')}</Field.Label>
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={t('garage.photo.choose')}
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null
                    if (file && file.size > 5 * 1024 * 1024) {
                      event.currentTarget.value = ''
                      setValidationMessage(t('garage.photo.fileTooLarge'))
                      return
                    }
                    if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                      event.currentTarget.value = ''
                      setValidationMessage(t('garage.photo.unsupportedType'))
                      return
                    }
                    setValidationMessage(null)
                    setPhotoFile(file)
                  }}
                />
                {preview?.file === photoFile && (
                  <Image
                    src={preview.url}
                    alt={t('garage.photo.label', { name: itemName || title })}
                    maxW="full"
                    maxH="48"
                    objectFit="contain"
                  />
                )}
                {dialog.kind === 'vehicle' &&
                  dialog.item?.hasPhoto &&
                  values.kind === 'vehicle' &&
                  !values.removePhoto && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPhotoFile(null)
                      setValues((current) =>
                        current.kind === 'vehicle'
                          ? { ...current, removePhoto: true }
                          : current,
                      )
                    }}
                  >
                    {t('garage.photo.remove')}
                  </Button>
                )}
                {values.kind === 'vehicle' && values.removePhoto && (
                  <Text textStyle="sm" color="fg.muted">
                    {t('garage.photo.removeSelected')}
                  </Text>
                )}
              </Field.Root>
            )}
          </>
        )}
        {validationMessage && (
          <Text role="alert" color="fg">
            {validationMessage}
          </Text>
        )}
      </Stack>
    </FormDialog>
  )
}

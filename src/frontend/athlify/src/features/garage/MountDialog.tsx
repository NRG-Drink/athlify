import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EntityPickerField } from '../../components/entity-picker/EntityPickerField'
import { FormDialog } from '../../components/FormDialog'
import { equipmentLabel, equipmentOptionLabel } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'
import { bikeOption, gadgetOption, selectionOptions } from '../activities/activityPickerOptions'
import { toEquipmentInput, toEquipmentValues } from './equipmentValues'
import { isGadget, kindOf, type Bike, type EquipmentItem, type Gadget } from './garageTypes'
import { useGarageMutations } from './useGarageMutations'

interface MountDialogProps {
  /** The item in focus, whose mounting is edited. */
  item: EquipmentItem
  bikes: readonly Bike[]
  hasMoreBikes: boolean
  gadgets: readonly Gadget[]
  hasMoreGadgets: boolean
  onClose: () => void
  onSaved: () => void
}

export function MountDialog({
  item,
  bikes,
  hasMoreBikes,
  gadgets,
  hasMoreGadgets,
  onClose,
  onSaved,
}: MountDialogProps) {
  const { t } = useTranslation()
  const mutations = useGarageMutations()
  const gadgetInFocus = isGadget(item)
  const [ids, setIds] = useState<string[]>(() =>
    (isGadget(item) ? item.bikes : (item.gadgets ?? [])).map((mounted) => mounted.id),
  )
  const today = localDateKey(new Date())
  const options = isGadget(item)
    ? bikes.map((bike) => ({
        ...bikeOption(bike),
        id: bike.id,
        label: equipmentOptionLabel(bike, today, t),
      }))
    : selectionOptions(gadgets, item.gadgets ?? [], (gadget) => ({
        ...gadgetOption(gadget),
        label: equipmentOptionLabel(gadget, today, t),
      }))

  const submit = () =>
    mutations.saveEquipment(
      {
        kind: kindOf(item),
        id: item.id,
        input: toEquipmentInput(toEquipmentValues(item)),
        bikeIds: gadgetInFocus ? ids : [],
        gadgetIds: gadgetInFocus ? [] : ids,
      },
      { onSuccess: onSaved },
    )

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t(`garage.showroom.mount.${kindOf(item)}.title`, { name: equipmentLabel(item) })}
      submitLabel={t('form.save')}
      busy={mutations.isSaving}
      onSubmit={submit}
    >
      <EntityPickerField
        multiple
        chips
        label={t(gadgetInFocus ? 'garage.fields.mountedOn' : 'garage.fields.gadgets')}
        options={options}
        value={ids}
        onChange={setIds}
        hasMore={gadgetInFocus ? hasMoreBikes : hasMoreGadgets}
      />
    </FormDialog>
  )
}

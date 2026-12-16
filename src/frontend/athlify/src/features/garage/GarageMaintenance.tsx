import { Button, Stack, Text } from '@chakra-ui/react'
import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBike, LuGauge, LuPlus, LuWatch } from 'react-icons/lu'
import { PageEmptyState } from '../../components/Page'
import { GarageSection } from './GarageSection'
import type { MaintenanceEntry } from './maintenance'
import { MaintenanceList } from './MaintenanceList'
import type { MaintenanceActions } from './MaintenanceRow'
import type { EquipmentKind } from './garageTypes'

interface GarageMaintenanceProps extends MaintenanceActions {
  entries: readonly MaintenanceEntry[]
  /** The item in focus; the list then holds its intervals, inactive ones included. */
  focusName?: string
  /** The intervals of the equipment related to the item in focus, which can be hidden. */
  related?: {
    kind: EquipmentKind
    shown: boolean
    onToggle: () => void
  }
  showInactive: boolean
  onToggleInactive: () => void
  /** There is equipment an interval can belong to. */
  canAdd: boolean
  /** The server has more gadgets than the page loaded, so their intervals are missing. */
  shownGadgets: number | null
  addRef: Ref<HTMLButtonElement>
  onAdd: () => void
}

export function GarageMaintenance({
  entries,
  focusName,
  related,
  showInactive,
  onToggleInactive,
  canAdd,
  shownGadgets,
  addRef,
  onAdd,
  ...actions
}: GarageMaintenanceProps) {
  const { t } = useTranslation()
  const inactive = entries.filter(({ cycle }) => cycle.status === 'INACTIVE')
  const active = entries.filter(({ cycle }) => cycle.status !== 'INACTIVE')

  const focused = focusName !== undefined
  const listed = focused ? [...active, ...inactive] : active

  const content = () => {
    if (showInactive && !focused) {
      return inactive.length > 0 ? (
        <MaintenanceList entries={inactive} {...actions} />
      ) : (
        <Text color="fg.muted">{t('garage.maintenance.noneInactive')}</Text>
      )
    }
    if (listed.length === 0) {
      return (
        <PageEmptyState
          icon={LuGauge}
          title={t('garage.maintenance.emptyTitle')}
          message={t('garage.maintenance.emptyMessage')}
          action={
            canAdd ? (
              <Button onClick={onAdd}>
                <LuPlus aria-hidden />
                {t('garage.maintenance.add')}
              </Button>
            ) : undefined
          }
        />
      )
    }
    return <MaintenanceList entries={listed} {...actions} />
  }

  return (
    <GarageSection
      id="garage-maintenance-heading"
      title={t('garage.maintenance.title')}
      add={{
        label: focused
          ? t('garage.showroom.addInterval', { name: focusName })
          : t('garage.maintenance.add'),
        onClick: onAdd,
        disabled: !canAdd,
      }}
      addRef={addRef}
      toggle={
        related && {
          label: t(`garage.showroom.related.${related.kind}`),
          icon: related.kind === 'gadget' ? LuWatch : LuBike,
          pressed: related.shown,
          onToggle: related.onToggle,
        }
      }
      outOfService={
        focused
          ? undefined
          : {
              label: t('garage.maintenance.showInactive'),
              count: inactive.length,
              pressed: showInactive,
              onToggle: onToggleInactive,
            }
      }
    >
      <Stack gap="3">
        {content()}
        {shownGadgets !== null && (
          <Text textStyle="sm" color="fg.muted">
            {t('garage.maintenance.gadgetsLimited', { shown: shownGadgets })}
          </Text>
        )}
      </Stack>
    </GarageSection>
  )
}

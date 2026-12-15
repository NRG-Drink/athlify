import { Button, Stack, Text } from '@chakra-ui/react'
import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { LuGauge, LuPlus } from 'react-icons/lu'
import { PageEmptyState } from '../../components/Page'
import { GarageSection } from './GarageSection'
import type { MaintenanceEntry } from './maintenance'
import { MaintenanceList } from './MaintenanceList'
import type { MaintenanceActions } from './MaintenanceRow'
import { useOutOfServiceView } from './useOutOfServiceView'

interface GarageMaintenanceProps extends MaintenanceActions {
  entries: readonly MaintenanceEntry[]
  /** A deep link to the maintenance of a retired item. */
  linkedRetiredId: string | null
  /** There is equipment an interval can belong to. */
  canAdd: boolean
  /** The server has more gadgets than the page loaded, so their intervals are missing. */
  shownGadgets: number | null
  addRef: Ref<HTMLButtonElement>
  onAdd: () => void
}

export function GarageMaintenance({
  entries,
  linkedRetiredId,
  canAdd,
  shownGadgets,
  addRef,
  onAdd,
  ...actions
}: GarageMaintenanceProps) {
  const { t } = useTranslation()
  const [showInactive, toggleInactive] = useOutOfServiceView(linkedRetiredId)
  const inactive = entries.filter(({ cycle }) => cycle.status === 'INACTIVE')
  const active = entries.filter(({ cycle }) => cycle.status !== 'INACTIVE')

  const content = () => {
    if (showInactive) {
      return inactive.length > 0 ? (
        <MaintenanceList entries={inactive} {...actions} />
      ) : (
        <Text color="fg.muted">{t('garage.maintenance.noneInactive')}</Text>
      )
    }
    if (active.length === 0) {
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
    return <MaintenanceList entries={active} {...actions} />
  }

  return (
    <GarageSection
      id="garage-maintenance-heading"
      title={t('garage.maintenance.title')}
      add={{ label: t('garage.maintenance.add'), onClick: onAdd, disabled: !canAdd }}
      addRef={addRef}
      outOfService={{
        label: t('garage.maintenance.showInactive'),
        count: inactive.length,
        pressed: showInactive,
        onToggle: toggleInactive,
      }}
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

import { Button, Text } from '@chakra-ui/react'
import { useCallback, useState, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBike, LuGauge, LuPlus, LuWatch } from 'react-icons/lu'
import { PageEmptyState } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import { GarageSection } from './GarageSection'
import { MaintenanceList } from './MaintenanceList'
import { MaintenanceSkeleton } from './MaintenanceSkeleton'
import type { MaintenanceList_query$key } from './__generated__/MaintenanceList_query.graphql'
import type { MaintenanceActions } from './MaintenanceRow'
import type { EquipmentKind, MaintenanceFilter } from './garageTypes'

interface GarageMaintenanceProps extends MaintenanceActions {
  /** The item in focus; the list then holds its intervals, inactive ones included. */
  focus?: { kind: EquipmentKind; id: string; name: string }
  /** The equipment related to the item in focus, whose intervals can be hidden. */
  related?: {
    kind: EquipmentKind
    shown: boolean
    onToggle: () => void
  }
  inactiveCount: number
  showInactive: boolean
  onToggleInactive: () => void
  /** There is equipment an interval can belong to. */
  canAdd: boolean
  addRef: Ref<HTMLButtonElement>
  onAdd: () => void
  count: number
  fetchKey: number
  /** The unfiltered list, loaded with the page. */
  loaded: MaintenanceList_query$key
  onLoaded: (count: number) => void
  onRetry: () => void
}

const ALL_STATUSES = ['DUE', 'DUE_SOON', 'UNKNOWN', 'OK', 'INACTIVE'] as const

export function GarageMaintenance({
  focus,
  related,
  inactiveCount,
  showInactive,
  onToggleInactive,
  canAdd,
  addRef,
  onAdd,
  count,
  fetchKey,
  loaded,
  onLoaded,
  onRetry,
  ...actions
}: GarageMaintenanceProps) {
  const { t } = useTranslation()
  const inactiveOnly = showInactive && !focus
  const filter: MaintenanceFilter = {
    status: focus ? ALL_STATUSES : inactiveOnly ? ['INACTIVE'] : null,
    bike: focus?.kind === 'bike' ? focus.id : null,
    gadget: focus?.kind === 'gadget' ? focus.id : null,
    includeRelated: related?.shown ?? true,
  }

  const unfiltered = !focus && !inactiveOnly
  const filterKey = JSON.stringify(filter)
  const [total, setTotal] = useState<{ key: string; value: number } | null>(null)
  const reportTotal = useCallback(
    (value: number) => setTotal({ key: filterKey, value }),
    [filterKey],
  )

  const empty = inactiveOnly ? (
    <Text color="fg.muted">{t('garage.maintenance.noneInactive')}</Text>
  ) : (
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

  return (
    <GarageSection
      id="garage-maintenance-heading"
      title={t('garage.maintenance.title')}
      count={total?.key === filterKey ? total.value : null}
      add={{
        label: focus
          ? t('garage.showroom.addInterval', { name: focus.name })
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
        focus
          ? undefined
          : {
              label: t('garage.maintenance.showInactive'),
              count: inactiveCount,
              pressed: showInactive,
              onToggle: onToggleInactive,
            }
      }
    >
      <QueryBoundary
        key={filterKey}
        onRetry={onRetry}
        fallback={<MaintenanceSkeleton />}
        errorMessage={t('garage.maintenance.loadFailed')}
      >
        <MaintenanceList
          loaded={unfiltered ? loaded : undefined}
          filter={filter}
          count={count}
          fetchKey={fetchKey}
          empty={empty}
          onLoaded={onLoaded}
          onTotal={reportTotal}
          {...actions}
        />
      </QueryBoundary>
    </GarageSection>
  )
}

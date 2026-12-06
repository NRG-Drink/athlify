import { useTranslation } from 'react-i18next'
import type { MaintenanceCycle } from './garageTypes'
import { equipmentStatus } from './maintenance'
import { StatusBadge } from './StatusBadge'

export function EquipmentStatusBadge({ cycles }: { cycles: readonly MaintenanceCycle[] }) {
  const { t } = useTranslation()
  const maintenance = equipmentStatus(cycles)

  return (
    maintenance && (
      <StatusBadge status={maintenance.status}>
        {t(`garage.equipmentStatus.${maintenance.status}`, { count: maintenance.count })}
      </StatusBadge>
    )
  )
}

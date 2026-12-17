import { useTranslation } from 'react-i18next'
import type { IconType } from 'react-icons'
import type { MaintenanceCycle } from './garageTypes'
import { equipmentStatus } from './maintenance'
import { StatusBadge } from './StatusBadge'

interface EquipmentStatusBadgeProps {
  cycles: readonly MaintenanceCycle[]
  icon?: IconType
  prefix?: string
}

export function EquipmentStatusBadge({ cycles, icon, prefix }: EquipmentStatusBadgeProps) {
  const { t } = useTranslation()
  const maintenance = equipmentStatus(cycles)

  return (
    maintenance && (
      <StatusBadge status={maintenance.status} icon={icon} prefix={prefix}>
        {t(`garage.equipmentStatus.${maintenance.status}`, { count: maintenance.count })}
      </StatusBadge>
    )
  )
}

import { Box, Flex } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuClock } from 'react-icons/lu'
import { TbRoad } from 'react-icons/tb'
import { useFormat } from '../../i18n/useFormat'
import { LIMIT_POSITION, maintenanceBar, statusStyle, type BarMarker } from './maintenance'
import type { MaintenanceCycle } from './garageTypes'

const anchorOf = (position: number) => {
  if (position < 30) return { transform: 'translateX(-5px)', align: 'flex-start' }
  if (position > 55) return { transform: 'translateX(calc(-100% + 5px))', align: 'flex-end' }
  return { transform: 'translateX(-50%)', align: 'center' }
}

interface MarkerProps {
  marker: BarMarker
  side: 'top' | 'bottom'
  text: string
  muted: boolean
}

function Marker({ marker, side, text, muted }: MarkerProps) {
  const { transform, align } = anchorOf(marker.position)
  const Icon = side === 'top' ? LuClock : TbRoad
  const color = muted ? 'fg.muted' : marker.over ? 'maintenance.due.fg' : 'fg'
  const tip = (
    <Box
      w="2.5"
      h="2"
      bg="currentColor"
      clipPath={
        side === 'top' ? 'polygon(0 0, 100% 0, 50% 100%)' : 'polygon(50% 0, 100% 100%, 0 100%)'
      }
    />
  )

  return (
    <Flex
      position="absolute"
      {...(side === 'top' ? { bottom: '100%' } : { top: '100%' })}
      left={`${marker.position}%`}
      transform={transform}
      direction="column"
      align={align}
      color={color}
      textStyle="xs"
      whiteSpace="nowrap"
      fontVariantNumeric="tabular-nums"
    >
      {side === 'bottom' && tip}
      <Flex align="center" gap="1">
        <Icon aria-hidden />
        {text}
      </Flex>
      {side === 'top' && tip}
    </Flex>
  )
}

export function MaintenanceBar({ cycle }: { cycle: MaintenanceCycle }) {
  const { t } = useTranslation()
  const format = useFormat()
  const { time, distance, fill } = maintenanceBar(cycle)
  const { token } = statusStyle(cycle.status)
  const inactive = cycle.status === 'INACTIVE'
  const unknown = cycle.status === 'UNKNOWN' && !distance
  const timeText = time
    ? t(`garage.maintenance.bar.${time.over ? 'daysOver' : 'daysLeft'}`, { count: time.amount })
    : ''
  const distanceText = distance
    ? t(`garage.maintenance.bar.${distance.over ? 'distanceOver' : 'distanceLeft'}`, {
        value: format.number(distance.amount, 0),
      })
    : ''
  const label = [
    t(`garage.status.${cycle.status}`, { defaultValue: t('garage.status.UNKNOWN') }),
    timeText,
    distanceText,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <Box role="img" aria-label={label} py="6">
      <Box
        position="relative"
        h="2.5"
        borderRadius="l1"
        {...(unknown
          ? { borderWidth: '1px', borderStyle: 'dashed', borderColor: 'fg.muted' }
          : { bg: 'bg.muted' })}
      >
        {!inactive && !unknown && (
          <Box
            position="absolute"
            insetY="0"
            left={`${LIMIT_POSITION}%`}
            right="0"
            backgroundImage="repeating-linear-gradient(135deg, transparent 0 5px, color-mix(in srgb, var(--chakra-colors-maintenance-due-fg) 35%, transparent) 5px 8px)"
          />
        )}
        <Box
          position="absolute"
          insetY="0"
          left="0"
          w={`${fill}%`}
          borderRadius="l1"
          bg={inactive ? 'fg.muted' : `${token}.fg`}
          opacity={inactive ? '0.5' : undefined}
        />
        {!unknown && (
          <Box
            position="absolute"
            top="-1"
            bottom="-1"
            left={`${LIMIT_POSITION}%`}
            w="0.5"
            bg="fg"
          />
        )}
        {time && <Marker marker={time} side="top" text={timeText} muted={inactive} />}
        {distance && (
          <Marker marker={distance} side="bottom" text={distanceText} muted={inactive} />
        )}
      </Box>
    </Box>
  )
}

import { IconButton, Input, InputGroup, Popover, Stack } from '@chakra-ui/react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuClock } from 'react-icons/lu'
import { formatTime, HOUR_STEPS, MINUTE_STEPS, parseTime } from '../lib/dates'
import { TimeGrid } from './TimeGrid'

interface TimeFieldProps {
  /** `HH:MM`, empty when no time is set. */
  value: string
  onChange: (value: string) => void
  /** Accessible name of the text field. */
  label: string
  invalid?: boolean
}

/**
 * A time of day as `HH:MM` (24 h). It can be typed (`1930`, `19.30` and `7` are normalised when the
 * field is left) or picked from a popup with the hours and the minutes in steps of five. The popup is
 * not portalled, so it works inside a dialog's focus trap.
 */
export function TimeField({ value, onChange, label, invalid }: TimeFieldProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const time = parseTime(value)
  const pick = (next: { hours: number; minutes: number }) => onChange(formatTime(next))
  const ownInputId = useId()

  return (
    <Popover.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      positioning={{ placement: 'bottom-end' }}
      // The 36 buttons only exist while the picker is open.
      lazyMount
      unmountOnExit
    >
      <InputGroup
        endElement={
          <Popover.Trigger asChild>
            <IconButton variant="ghost" size="xs" aria-label={t('form.openTimePicker')} me="-2">
              <LuClock />
            </IconButton>
          </Popover.Trigger>
        }
      >
        <Input
          id={ownInputId}
          aria-label={label}
          aria-invalid={invalid || undefined}
          placeholder="HH:MM"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => {
            if (time) onChange(formatTime(time))
          }}
        />
      </InputGroup>
      <Popover.Positioner>
        <Popover.Content width="auto" bg="bg.panel">
          <Popover.Body p="3">
            <Stack gap="3">
              <TimeGrid
                legend={t('form.hours')}
                values={HOUR_STEPS}
                chosen={time?.hours}
                onPick={(hours) => pick({ hours, minutes: time?.minutes ?? 0 })}
              />
              <TimeGrid
                legend={t('form.minutes')}
                values={MINUTE_STEPS}
                chosen={time?.minutes}
                onPick={(minutes) => {
                  pick({ hours: time?.hours ?? 0, minutes })
                  setOpen(false)
                }}
              />
            </Stack>
          </Popover.Body>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  )
}

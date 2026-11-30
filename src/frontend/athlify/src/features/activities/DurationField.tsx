import { IconButton, Input, InputGroup, Popover, Stack } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuTimer } from 'react-icons/lu'
import { TimeGrid } from '../../components/TimeGrid'
import { HOUR_STEPS, MINUTE_STEPS } from '../../lib/dates'
import { parseDuration } from './activityInput'
import { formatDuration } from './activityFormatting'

interface DurationFieldProps {
  /** `h:mm`, or the typed text (such as hours) until the field is left. */
  value: string
  onChange: (value: string) => void
  /** Accessible name of the text field. */
  label: string
  invalid?: boolean
}

/**
 * A duration as `h:mm`. It can be typed as `h:mm` or as whole or decimal hours (`3` becomes `3:00`, `1.5` and `1,5`
 * become `1:30` when the field is
 * left) or
 * picked from a popup with the hours 0 to 23 and the minutes in steps of five; longer durations are
 * typed. Invalid text stays, so the caller's validation reports it. The popup is not portalled.
 */
export function DurationField({ value, onChange, label, invalid }: DurationFieldProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const seconds = parseDuration(value)
  const duration =
    seconds !== null && Number.isSafeInteger(seconds)
      ? { hours: Math.floor(seconds / 3600), minutes: Math.floor((seconds % 3600) / 60) }
      : null
  const pick = (next: { hours: number; minutes: number }) =>
    onChange(formatDuration(next.hours * 3600 + next.minutes * 60))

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
            <IconButton variant="ghost" size="xs" aria-label={t('form.openDurationPicker')} me="-2">
              <LuTimer />
            </IconButton>
          </Popover.Trigger>
        }
      >
        <Input
          aria-label={label}
          aria-invalid={invalid || undefined}
          placeholder="h:mm"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => {
            if (duration) onChange(formatDuration(duration.hours * 3600 + duration.minutes * 60))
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
                chosen={duration?.hours}
                onPick={(hours) => pick({ hours, minutes: duration?.minutes ?? 0 })}
              />
              <TimeGrid
                legend={t('form.minutes')}
                values={MINUTE_STEPS}
                chosen={duration?.minutes}
                onPick={(minutes) => {
                  pick({ hours: duration?.hours ?? 0, minutes })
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

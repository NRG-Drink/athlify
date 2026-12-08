import { Fieldset, RadioGroup, Stack, Table, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { SelectField } from '../../components/SelectField'
import { useFormat } from '../../i18n/useFormat'
import type { FilterOption } from '../activities/activityFilters'
import { formatDuration } from '../activities/activityFormatting'
import type { WahooPreview } from './useWahooSync'

const wahooChoices = ['LINK', 'IMPORT', 'SKIP', 'LATER'] as const
export type WahooChoiceAction = (typeof wahooChoices)[number]

export interface WahooChoice {
  action: WahooChoiceAction
  /** Empty for the type the ride maps to, which may be none. */
  typeId: string
}

interface WahooDuplicateFieldProps {
  duplicate: WahooPreview['duplicates'][number]
  choice: WahooChoice
  types: readonly FilterOption[]
  onChange: (choice: WahooChoice) => void
}

/** One possible duplicate: both sides line by line and what to do with the Wahoo ride. */
export function WahooDuplicateField({
  duplicate,
  choice,
  types,
  onChange,
}: WahooDuplicateFieldProps) {
  const { t } = useTranslation()
  const format = useFormat()
  const { ride, match } = duplicate
  const name = ride.name || ride.type?.name || t('activities.untyped')
  const rows = [
    {
      label: t('wahoo.sync.start'),
      wahoo: format.dateTime(ride.date),
      own: format.dateTime(match.date),
    },
    {
      label: t('wahoo.sync.distance'),
      wahoo: format.measure(ride.distance, 'km', 1),
      own: format.measure(match.distance, 'km', 1),
    },
    {
      label: t('wahoo.sync.duration'),
      wahoo: formatDuration(ride.time),
      own: formatDuration(match.time),
    },
  ]

  return (
    <Fieldset.Root>
      <Fieldset.Legend fontWeight="semibold">
        {t('wahoo.sync.duplicate', { date: format.date(ride.date), name })}
      </Fieldset.Legend>
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row bg="transparent">
            <Table.ColumnHeader />
            <Table.ColumnHeader>Wahoo</Table.ColumnHeader>
            <Table.ColumnHeader>{t('wahoo.sync.yourRide')}</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((row) => (
            <Table.Row key={row.label} bg="transparent">
              <Table.Cell as="th" color="fg.muted" textAlign="start">
                {row.label}
              </Table.Cell>
              <Table.Cell fontWeight={row.wahoo === row.own ? undefined : 'semibold'}>
                {row.wahoo}
              </Table.Cell>
              <Table.Cell fontWeight={row.wahoo === row.own ? undefined : 'semibold'}>
                {row.own}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      <RadioGroup.Root
        value={choice.action}
        onValueChange={({ value }) => onChange({ ...choice, action: value as WahooChoiceAction })}
      >
        <Stack direction={{ base: 'column', md: 'row' }} gap="3">
          {wahooChoices.map((action) => (
            <RadioGroup.Item key={action} value={action}>
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText>{t(`wahoo.sync.choice.${action}`)}</RadioGroup.ItemText>
            </RadioGroup.Item>
          ))}
        </Stack>
      </RadioGroup.Root>
      {choice.action === 'SKIP' && (
        <Text textStyle="sm" color="fg.muted">
          {t('wahoo.sync.skipForever')}
        </Text>
      )}
      {choice.action === 'IMPORT' && (
        <SelectField
          label={t('wahoo.sync.type')}
          value={choice.typeId}
          emptyLabel={ride.type ? undefined : '—'}
          options={types}
          onChange={(typeId) => onChange({ ...choice, typeId })}
        />
      )}
    </Fieldset.Root>
  )
}

import { Button, HStack, Input, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate, parseDate } from '../lib/dates'
import { dateFromKey, localDateKey, resolveDateKey } from '../lib/period'
import { isRelativeDate } from '../lib/relativeDate'
import { DateField } from './DateField'

interface RelativeDateFieldProps {
  /** Accessible name of the input. */
  label: string
  /** The stored value: `YYYY-MM-DD`, a relative date such as `now-7d`, or empty. */
  value: string
  /** Called with a valid stored value only; invalid text never reaches the caller. */
  onCommit: (value: string) => void
  /** Reports whether the typed text is currently not a usable date. */
  onInvalidChange?: (invalid: boolean) => void
  /** Text of the inline error for an invalid absolute date. */
  invalidDateText: string
  /** Whether clearing the text commits an empty value. */
  commitEmpty?: boolean
  portalled?: boolean
}

type Mode = 'absolute' | 'relative'

interface Draft {
  text: string
  mode: Mode
  basedOn: string
}

const DAY_MS = 86_400_000

const COMPLETE_DATE = /^\d{1,2}\.\d{1,2}\.(?:\d{2}|\d{4})$/
const FOUR_DIGIT_YEAR = /^\d{1,2}\.\d{1,2}\.\d{4}$/

function toAbsoluteText(value: string): string {
  const match = resolveDateKey(value).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return match ? `${match[3]}.${match[2]}.${match[1]}` : ''
}

function nearestRelative(value: string): string {
  if (!value) return ''
  const key = resolveDateKey(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return ''
  const days = Math.round(
    (dateFromKey(localDateKey(new Date())).getTime() - dateFromKey(key).getTime()) / DAY_MS,
  )
  if (days === 0) return 'now/d'
  return days > 0 ? `now-${days}d/d` : `now+${-days}d/d`
}

function draftFor(value: string, previous: Draft): Draft {
  if (previous.basedOn === value) return previous
  const mode: Mode = value ? (isRelativeDate(value) ? 'relative' : 'absolute') : previous.mode
  return { text: mode === 'relative' ? value : toAbsoluteText(value), mode, basedOn: value }
}

/**
 * A date that is either absolute (a calendar field) or relative to now (a text field for an
 * expression such as `now-7d/d`, with a preview of the date it resolves to today). The text typed
 * stays in the field; only a valid date or expression is committed.
 */
export function RelativeDateField({
  label,
  value,
  onCommit,
  onInvalidChange,
  invalidDateText,
  commitEmpty = false,
  portalled,
}: RelativeDateFieldProps) {
  const { t } = useTranslation()
  const [stored, setStored] = useState<Draft>(() =>
    draftFor(value, { text: '', mode: 'absolute', basedOn: '\u0000' }),
  )
  const draft = draftFor(value, stored)
  const trimmed = draft.text.trim()
  const relative = draft.mode === 'relative'
  const invalid = relative
    ? trimmed !== '' && !isRelativeDate(trimmed)
    : COMPLETE_DATE.test(trimmed) && !parseDate(trimmed)

  const report = (text: string, mode: Mode) => {
    const value = text.trim()
    const bad =
      mode === 'relative'
        ? value !== '' && !isRelativeDate(value)
        : COMPLETE_DATE.test(value) && !parseDate(value)
    onInvalidChange?.(bad)
  }

  const change = (text: string) => {
    setStored({ ...draft, text })
    report(text, draft.mode)
    const next = text.trim()
    if (next === '') {
      if (commitEmpty) onCommit('')
    } else if (relative) {
      if (isRelativeDate(next)) onCommit(next)
    } else {
      const date = parseDate(next)
      if (date && FOUR_DIGIT_YEAR.test(next)) onCommit(localDateKey(date))
    }
  }

  const toggle = () => {
    const mode: Mode = relative ? 'absolute' : 'relative'
    const text = relative ? toAbsoluteText(value) : nearestRelative(value)
    setStored({ text, mode, basedOn: value })
    onInvalidChange?.(false)
    if (relative) {
      if (value && isRelativeDate(value)) onCommit(resolveDateKey(value))
    } else if (text) {
      onCommit(text)
    }
  }

  const previewDate = relative && trimmed && !invalid ? dateFromKey(resolveDateKey(trimmed)) : null

  return (
    <Stack gap="1">
      <HStack gap="1" align="start">
        {relative ? (
          <Input
            aria-label={label}
            aria-invalid={invalid || undefined}
            placeholder={t('relativeDate.placeholder')}
            value={draft.text}
            onChange={(event) => change(event.target.value)}
          />
        ) : (
          <DateField
            label={label}
            value={draft.text}
            invalid={invalid}
            onChange={change}
            portalled={portalled}
          />
        )}
        <Button
          size="xs"
          variant="ghost"
          aria-pressed={relative}
          aria-label={t(relative ? 'relativeDate.useAbsolute' : 'relativeDate.useRelative', {
            label,
          })}
          onClick={toggle}
        >
          {t(relative ? 'relativeDate.absolute' : 'relativeDate.relative')}
        </Button>
      </HStack>
      {previewDate && (
        <Text fontSize="xs" color="fg.muted">
          {t('relativeDate.preview', { date: formatDate(previewDate) })}
        </Text>
      )}
      {invalid && (
        <Text role="alert" fontSize="xs" color="fg.error">
          {relative ? t('relativeDate.invalid') : invalidDateText}
        </Text>
      )}
    </Stack>
  )
}

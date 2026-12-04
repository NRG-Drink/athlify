import {
  Box,
  Code,
  HStack,
  IconButton,
  Input,
  InputGroup,
  Popover,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react'
import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendarClock, LuCalendarDays, LuInfo } from 'react-icons/lu'
import { formatDate, formatDayMonth, parseDate, two } from '../lib/dates'
import { dateFromKey, localDateKey, resolveDateKey } from '../lib/period'
import { isRelativeDate, relativeDateUnits, resolveRelativeDate } from '../lib/relativeDate'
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

interface SyntaxHelpProps {
  portalled: boolean
}

const helpExamples = ['now', 'now-7d', 'now-1d/d', 'now/w', 'now/M', 'now-1M/M', 'now/y'] as const

/** A small info button that explains the relative date syntax; the examples show today's dates. */
function SyntaxHelp({ portalled }: SyntaxHelpProps) {
  const { t } = useTranslation()
  const now = new Date()
  const content = (
    <Popover.Positioner>
      <Popover.Content
        width="min(21rem, calc(100vw - 2rem))"
        bg="bg.panel"
        borderWidth="1px"
        borderRadius="l3"
        _dark={{ shadow: 'none' }}
      >
        <Popover.Body p="3" fontSize="sm">
          <Stack gap="2">
            <Text fontWeight="medium">{t('relativeDate.help.title')}</Text>
            <Code size="sm" alignSelf="start">
              now[±N unit][/unit]
            </Code>
            <Text>{t('relativeDate.help.shift')}</Text>
            <Text>{t('relativeDate.help.round')}</Text>
            <Box display="flex" flexWrap="wrap" columnGap="3" rowGap="0.5">
              {relativeDateUnits.map((unit) => (
                <Text key={unit} as="span">
                  <Code size="sm">{unit}</Code> {t(`relativeDate.help.units.${unit}`)}
                </Text>
              ))}
            </Box>
            <Text color="fg.muted">{t('relativeDate.help.zone')}</Text>
            <Text color="fg.muted">
              {t('relativeDate.help.examples', { date: formatDate(now) })}
            </Text>
            <Box display="grid" gridTemplateColumns="max-content 1fr" columnGap="3" rowGap="0.5">
              {helpExamples.map((example) => (
                <Fragment key={example}>
                  <Code size="sm">{example}</Code>
                  <Text>{formatDate(resolveRelativeDate(example, now)!)}</Text>
                </Fragment>
              ))}
            </Box>
          </Stack>
        </Popover.Body>
      </Popover.Content>
    </Popover.Positioner>
  )

  return (
    <Popover.Root
      positioning={{
        placement: 'bottom-end',
        gutter: 8,
        strategy: portalled ? 'absolute' : 'fixed',
      }}
      lazyMount
    >
      <Popover.Trigger asChild>
        <IconButton size="2xs" variant="ghost" aria-label={t('relativeDate.help.open')}>
          <LuInfo aria-hidden />
        </IconButton>
      </Popover.Trigger>
      {portalled ? <Portal>{content}</Portal> : content}
    </Popover.Root>
  )
}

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

  const previewText = previewDate
    ? `${formatDayMonth(previewDate)}${two(previewDate.getFullYear() % 100)}`
    : ''

  const endRef = useRef<HTMLDivElement>(null)
  const [endWidth, setEndWidth] = useState(0)
  useLayoutEffect(() => {
    const element = endRef.current
    if (!element) return
    const update = () => setEndWidth(element.offsetWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [relative, previewText])

  const toggleLabel = t(relative ? 'relativeDate.useAbsolute' : 'relativeDate.useRelative', {
    label,
  })

  return (
    <Stack gap="1">
      <HStack gap="1" align="center" w="full">
        <Box flex="1" minW="0">
          {relative ? (
            <InputGroup
              endElement={
                <HStack ref={endRef} gap="0.5">
                  {previewText && (
                    <Text
                      fontSize="xs"
                      color="fg.muted"
                      whiteSpace="nowrap"
                      title={t('relativeDate.preview', { date: formatDate(previewDate!) })}
                    >
                      {previewText}
                    </Text>
                  )}
                  <SyntaxHelp portalled={portalled ?? true} />
                </HStack>
              }
              endElementProps={{ pe: '1' }}
            >
              <Input
                aria-label={label}
                aria-invalid={invalid || undefined}
                placeholder={t('relativeDate.placeholder')}
                value={draft.text}
                pe={`${endWidth + 8}px`}
                onChange={(event) => change(event.target.value)}
              />
            </InputGroup>
          ) : (
            <DateField
              label={label}
              value={draft.text}
              invalid={invalid}
              onChange={change}
              portalled={portalled}
            />
          )}
        </Box>
        <IconButton
          size="xs"
          variant={relative ? 'subtle' : 'ghost'}
          aria-pressed={relative}
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={toggle}
        >
          {relative ? <LuCalendarDays aria-hidden /> : <LuCalendarClock aria-hidden />}
        </IconButton>
      </HStack>
      {invalid && (
        <Text role="alert" fontSize="xs" color="fg.error">
          {relative ? t('relativeDate.invalid') : invalidDateText}
        </Text>
      )}
    </Stack>
  )
}

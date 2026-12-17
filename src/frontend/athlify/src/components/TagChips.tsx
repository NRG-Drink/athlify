import { Flex, Popover, Portal, Tag, Text, chakra } from '@chakra-ui/react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { tagColorPalette } from '../lib/tagColors'

/** A chip: the label text is used for the overflow listing and the text alternative. */
export interface ChipItem {
  id: string
  label: string
  colorPalette?: string
  /** Replaces the plain label, for example with a link; the label stays the text alternative. */
  content?: ReactNode
}

interface ChipListProps {
  items: readonly ChipItem[]
  /**
   * Switches to one line that fits its container: the chips that fit are shown and the rest
   * folds into a "+N" chip. The value is the number of chips shown while the width cannot be
   * measured. Without it every chip flows in the parent's wrapping row.
   */
  limit?: number
  /** Where the one-line chips sit when they do not fill their container. */
  align?: 'start' | 'end'
}

/** The gap between chips in pixels, which is Chakra spacing 1. */
const CHIP_GAP = 4

interface Fit {
  count: number
  measured: boolean
  /** The widest a single chip may be, so that a long name shrinks before it pushes "+N" out. */
  room: number | null
}

const unmeasuredFit = (count: number): Fit => ({ count, measured: false, room: null })

function countThatFits(widths: readonly number[], moreWidth: number, available: number) {
  let used = 0
  let count = 0
  widths.forEach((width, index) => {
    if (count !== index) return
    const chip = width + (count > 0 ? CHIP_GAP : 0)
    const hasRest = index < widths.length - 1
    const needed = used + chip + (hasRest ? moreWidth + CHIP_GAP : 0)
    if (needed > available) return
    used += chip
    count += 1
  })
  return Math.max(count, 1)
}

function useFittingChips(labels: string, itemCount: number, fallback: number | undefined) {
  const container = useRef<HTMLDivElement>(null)
  const chips = useRef<(HTMLElement | null)[]>([])
  const more = useRef<HTMLElement | null>(null)
  const [fit, setFit] = useState<Fit>(unmeasuredFit(fallback ?? itemCount))
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const element = container.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setWidth(element.clientWidth))
    observer.observe(element)
    setWidth(element.clientWidth)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const unmeasured = unmeasuredFit(fallback ?? itemCount)
    const widths = Array.from(
      { length: itemCount },
      (_, index) => chips.current[index]?.offsetWidth ?? 0,
    )
    const canMeasure = width > 0 && widths.some((chipWidth) => chipWidth > 0)
    const next = canMeasure
      ? measuredFit(width, widths, more.current?.offsetWidth ?? 0)
      : unmeasured
    setFit((previous) =>
      previous.count === next.count &&
      previous.measured === next.measured &&
      previous.room === next.room
        ? previous
        : next,
    )
  }, [labels, itemCount, fallback, width, fit.count, fit.measured])

  return { container, chips, more, fit }
}

function measuredFit(width: number, widths: readonly number[], moreWidth: number): Fit {
  return {
    count: countThatFits(widths, moreWidth, width),
    measured: true,
    room: Math.max(width - moreWidth - CHIP_GAP, 0),
  }
}

const offscreen = { visibility: 'hidden', position: 'absolute', pointerEvents: 'none' } as const

function FittingChips({ items, limit, align = 'start' }: ChipListProps) {
  const { t } = useTranslation()
  const { container, chips, more, fit } = useFittingChips(
    items.map((item) => item.label).join('\n'),
    items.length,
    limit,
  )
  const hidden = items.slice(fit.count).map((item) => item.label)
  const hasHidden = hidden.length > 0
  const moreLabel = t('tags.moreAria', { count: hidden.length, names: hidden.join(', ') })
  const moreText = t('tags.more', { count: Math.max(hidden.length, 1) })
  const rest = items.slice(fit.count)
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const element = trigger.current
    if (!element) return
    const toggle = (event: MouseEvent) => {
      event.stopPropagation()
      setOpen((current) => !current)
    }
    const keepKey = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
    }
    element.addEventListener('click', toggle)
    element.addEventListener('keydown', keepKey)
    return () => {
      element.removeEventListener('click', toggle)
      element.removeEventListener('keydown', keepKey)
    }
  }, [hasHidden, fit.measured])

  return (
    <Flex
      ref={container}
      gap={`${CHIP_GAP}px`}
      wrap="nowrap"
      align="center"
      justify={align === 'end' ? 'flex-end' : 'flex-start'}
      overflow="hidden"
      position="relative"
      w="full"
      minW="0"
    >
      {items.map((item, index) => {
        if (!fit.measured && index >= fit.count) return null
        const placement = {
          flexShrink: 0,
          maxW: fit.room === null ? undefined : `${fit.room}px`,
          style: fit.measured && index >= fit.count ? offscreen : undefined,
          ref: (element: HTMLElement | null) => {
            chips.current[index] = element
          },
        }
        return (
          <Tag.Root
            key={item.id}
            size="sm"
            variant="subtle"
            fontSize="inherit"
            minH="6"
            borderRadius="l2"
            colorPalette={item.colorPalette}
            {...placement}
          >
            <Tag.Label>{item.content ?? item.label}</Tag.Label>
          </Tag.Root>
        )
      })}
      {(hasHidden || fit.measured) && (
        <chakra.span
          ref={more}
          flexShrink={0}
          display="inline-flex"
          style={hasHidden ? undefined : offscreen}
        >
          <Popover.Root
            open={open && hasHidden}
            onOpenChange={({ open: next }) => setOpen(next)}
            positioning={{ placement: 'bottom-start', gutter: 8 }}
            lazyMount
            unmountOnExit
          >
            <Popover.Trigger asChild>
              <Tag.Root
                asChild
                size="sm"
                variant="outline"
                fontSize="inherit"
                minH="6"
                borderRadius="l2"
                cursor="pointer"
              >
                <button
                  ref={trigger}
                  type="button"
                  tabIndex={hasHidden ? 0 : -1}
                  aria-label={moreLabel}
                >
                  <Tag.Label>{moreText}</Tag.Label>
                </button>
              </Tag.Root>
            </Popover.Trigger>
            <Portal>
              <Popover.Positioner>
                <Popover.Content
                  aria-label={t('tags.moreTitle', { count: rest.length })}
                  width="min(17.5rem, calc(100vw - 2rem))"
                  bg="bg.panel"
                  borderWidth="1px"
                  borderRadius="l3"
                  _dark={{ shadow: 'none' }}
                >
                  <Popover.Arrow>
                    <Popover.ArrowTip />
                  </Popover.Arrow>
                  <Popover.Body p="3" fontSize="sm">
                    <Text textStyle="xs" fontWeight="semibold" color="fg.muted" mb="2">
                      {t('tags.moreTitle', { count: rest.length })}
                    </Text>
                    <Flex wrap="wrap" gap="1.5">
                      {rest.map((item) => (
                        <Tag.Root
                          key={item.id}
                          size="sm"
                          variant="subtle"
                          fontSize="inherit"
                          minH="6"
                          borderRadius="l2"
                          maxW="full"
                          colorPalette={item.colorPalette}
                        >
                          <Tag.Label>{item.content ?? item.label}</Tag.Label>
                        </Tag.Root>
                      ))}
                    </Flex>
                  </Popover.Body>
                </Popover.Content>
              </Popover.Positioner>
            </Portal>
          </Popover.Root>
        </chakra.span>
      )}
    </Flex>
  )
}

export function ChipList({ items, limit, align }: ChipListProps) {
  if (items.length === 0) return null
  if (limit !== undefined) return <FittingChips items={items} limit={limit} align={align} />

  return items.map((item) => (
    <Tag.Root key={item.id} size="sm" variant="subtle" colorPalette={item.colorPalette} maxW="full">
      <Tag.Label lineClamp="none" overflowWrap="anywhere">
        {item.content ?? item.label}
      </Tag.Label>
    </Tag.Root>
  ))
}

interface TagChipsProps {
  tags: readonly { id: string; name: string; color?: string | null }[]
  limit?: number
  align?: 'start' | 'end'
}

export function TagChips({ tags, limit, align }: TagChipsProps) {
  const items = tags.map((tag) => ({
    id: tag.id,
    label: tag.name,
    colorPalette: tagColorPalette(tag.id, tag.color),
  }))
  return <ChipList items={items} limit={limit} align={align} />
}

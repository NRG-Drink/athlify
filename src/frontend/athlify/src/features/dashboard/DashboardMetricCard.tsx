import {
  Box,
  Button,
  Center,
  Collapsible,
  Flex,
  Heading,
  IconButton,
  Popover,
  Portal,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuInfo } from 'react-icons/lu'
import { FoldIndicator } from '../../components/FoldIndicator'

/** The chart area is this tall while loading, on error and when drawn, so the page does not jump. */
export const DASHBOARD_CHART_HEIGHT = 240

interface DashboardMetricCardProps {
  title: string
  status: 'loading' | 'failed' | 'ready'
  /** The shown content is out of date and about to be replaced. */
  busy?: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  onRetry: () => void
  /** Controls shown in the title row while the card is open, for example the metric selects. */
  controls?: ReactNode
  /** Short explanation in an info popover next to the title, for example which filters apply. */
  note?: string
  /** Shown when loading failed; the Dashboard's text unless the page names its own. */
  failedMessage?: string
  children: ReactNode
}

/** A titled panel around one chart, with an optional metric selector and loading and error states. */
export function DashboardMetricCard({
  title,
  status,
  busy,
  open,
  onOpenChange,
  onRetry,
  controls,
  note,
  failedMessage,
  children,
}: DashboardMetricCardProps) {
  const { t } = useTranslation()
  // The chart is expensive to draw. Opening paints the panel with a skeleton of the chart's
  // height first and draws the chart after that frame; closing drops the chart at once.
  const [chartDrawn, setChartDrawn] = useState(false)

  useEffect(() => {
    if (!open) return
    let timer: number | undefined
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => setChartDrawn(true), 0)
    })
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [open])

  const changeOpen = (next: boolean) => {
    if (!next) setChartDrawn(false)
    onOpenChange(next)
  }

  return (
    <Collapsible.Root
      open={open}
      onOpenChange={(details) => changeOpen(details.open)}
      display="flex"
      flexDirection="column"
    >
      <Box
        bg="bg.panel"
        borderWidth="1px"
        borderRadius="l3"
        p={{ base: '2', md: '3' }}
        display="flex"
        flexDirection="column"
        flex="1"
        gap="4"
      >
        <Flex align="center" wrap="wrap" columnGap="4" rowGap="2">
          <Heading as="h2" size="lg">
            <Collapsible.Trigger display="flex" gap="2" alignItems="center" textAlign="start">
              <FoldIndicator />
              {title}
            </Collapsible.Trigger>
          </Heading>
          {note && (
            <Popover.Root positioning={{ placement: 'bottom-start', gutter: 8 }} lazyMount>
              <Popover.Trigger asChild>
                <IconButton size="xs" variant="ghost" ms="-2" aria-label={t('page.info')}>
                  <LuInfo aria-hidden />
                </IconButton>
              </Popover.Trigger>
              <Portal>
                <Popover.Positioner>
                  <Popover.Content
                    width="min(20rem, calc(100vw - 2rem))"
                    bg="bg.panel"
                    borderWidth="1px"
                    borderRadius="l3"
                    _dark={{ shadow: 'none' }}
                  >
                    <Popover.Body p="3" fontSize="sm">
                      {note}
                    </Popover.Body>
                  </Popover.Content>
                </Popover.Positioner>
              </Portal>
            </Popover.Root>
          )}
          {open && controls && <Box ms="auto">{controls}</Box>}
        </Flex>
        <Collapsible.Content _open={{ animation: 'none' }} _closed={{ animation: 'none' }}>
          <Stack gap="4">
            {status === 'failed' && (
              <Center h={`${DASHBOARD_CHART_HEIGHT}px`} role="alert">
                <Stack align="center" gap="3">
                  <Text color="fg.error">{failedMessage ?? t('dashboard.loadFailed')}</Text>
                  <Button size="sm" variant="outline" onClick={onRetry}>
                    {t('page.retry')}
                  </Button>
                </Stack>
              </Center>
            )}

            {(status === 'loading' || (status === 'ready' && !chartDrawn)) && (
              <Skeleton
                h={`${DASHBOARD_CHART_HEIGHT}px`}
                borderRadius="l2"
                role="status"
                aria-busy="true"
                aria-label={t('page.loading')}
              />
            )}

            {status === 'ready' && chartDrawn && (
              <Box
                aria-busy={busy || undefined}
                opacity={busy ? 0.6 : undefined}
                transition="opacity 0.15s"
              >
                {children}
              </Box>
            )}
          </Stack>
        </Collapsible.Content>
      </Box>
    </Collapsible.Root>
  )
}

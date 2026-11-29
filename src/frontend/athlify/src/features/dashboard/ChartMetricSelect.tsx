import { Button, Flex, Popover, Portal } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown } from 'react-icons/lu'
import { Checklist, type ChecklistOption } from '../../components/Checklist'
import { chartKinds, type ChartKind } from './dashboardMetrics'

interface ChartMetricSelectProps {
  /** Name of the topic group, shown on the button and as the name of the list. */
  label: string
  options: readonly ChecklistOption[]
  /** The ticked ids of this group. */
  value: readonly string[]
  onChange: (value: string[]) => void
  /** Ids that cannot be unticked, so the chart always keeps one metric. */
  lockedIds: readonly string[]
  /** The chart type a metric is drawn with. */
  kindOf: (id: string) => ChartKind
  onKindChange: (id: string, kind: ChartKind) => void
}

/** A button that opens the metrics of one topic group as a multi-select. */
export function ChartMetricSelect({
  label,
  options,
  value,
  onChange,
  lockedIds,
  kindOf,
  onKindChange,
}: ChartMetricSelectProps) {
  const { t } = useTranslation()
  return (
    <Popover.Root positioning={{ placement: 'bottom-start', gutter: 8 }} lazyMount unmountOnExit>
      <Popover.Trigger asChild>
        <Button size="sm" variant={value.length > 0 ? 'solid' : 'outline'}>
          {label} ({value.length})
          <LuChevronDown aria-hidden />
        </Button>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <Popover.Content
            aria-label={label}
            colorPalette="brand"
            width="min(18rem, calc(100vw - 2rem))"
            borderRadius="l3"
            _dark={{ shadow: 'none' }}
          >
            <Popover.Body>
              <Checklist
                label={label}
                options={options}
                value={value}
                onChange={onChange}
                lockedIds={lockedIds}
                renderTrailing={(option, checked) =>
                  checked && (
                    <Flex
                      role="group"
                      aria-label={t('dashboard.chart.kindGroup', { metric: option.label })}
                      gap="1"
                    >
                      {chartKinds.map((kind) => (
                        <Button
                          key={kind}
                          size="xs"
                          variant={kindOf(option.id) === kind ? 'solid' : 'outline'}
                          aria-pressed={kindOf(option.id) === kind}
                          onClick={() => onKindChange(option.id, kind)}
                        >
                          {t(`dashboard.chart.kind.${kind}`)}
                        </Button>
                      ))}
                    </Flex>
                  )
                }
              />
            </Popover.Body>
          </Popover.Content>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  )
}

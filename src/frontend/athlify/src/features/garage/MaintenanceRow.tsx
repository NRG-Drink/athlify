import {
  Box,
  chakra,
  Flex,
  Grid,
  Heading,
  IconButton,
  Popover,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuChevronUp, LuWrench } from 'react-icons/lu'
import { equipmentLabel } from '../../lib/equipment'
import { ActionsMenu } from './ActionsMenu'
import { EquipmentPreviewCard } from './EquipmentPreviewCard'
import { MaintenanceBar } from './MaintenanceBar'
import { MaintenanceDates } from './MaintenanceDates'
import { ServicePopoverContent } from './ServicePopoverContent'
import type { EquipmentKind, MaintenanceCycle } from './garageTypes'

export interface MaintenanceActions {
  busy: boolean
  onLogService: (cycle: MaintenanceCycle, date: string, onSaved: () => void) => void
  onEdit: (cycle: MaintenanceCycle) => void
  onDelete: (cycle: MaintenanceCycle) => void
}

/** The bicycle or gadget an interval of the list belongs to. */
export interface MaintenanceOwner {
  kind: EquipmentKind
  id: string
  brand: string
  model: string
  nickname: string | null | undefined
  purchaseDate: string | null | undefined
}

interface MaintenanceRowProps extends MaintenanceActions {
  cycle: MaintenanceCycle
  owner: MaintenanceOwner
  open: boolean
  onToggle: () => void
}

export function MaintenanceRow({
  cycle,
  owner,
  open,
  onToggle,
  busy,
  onLogService,
  onEdit,
  onDelete,
}: MaintenanceRowProps) {
  const { t } = useTranslation()
  const [logging, setLogging] = useState(false)
  const actions = useRef<HTMLDivElement>(null)
  const detailsId = useId()
  const row = useRef<HTMLDivElement>(null)
  const equipment = equipmentLabel(owner)
  const name = `${cycle.name} · ${equipment}`
  const inactive = cycle.status === 'INACTIVE'
  const logLabel = t('garage.maintenance.logServiceNamed', { name })
  const toggleFromRow = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as Element
    if (!event.currentTarget.contains(target)) return
    if (!target.closest('button, a, [data-details]')) onToggle()
  }

  useEffect(() => {
    if (open) row.current?.scrollIntoView?.({ block: 'nearest' })
  }, [open])

  return (
    <Grid
      ref={row}
      as="li"
      cursor="pointer"
      onClick={toggleFromRow}
      px="4"
      py="2"
      columnGap="5"
      alignItems="center"
      borderBottomWidth="1px"
      borderColor="border"
      _last={{ borderBottomWidth: '0' }}
      bg={open ? 'bg.subtle' : undefined}
      templateColumns={{ base: 'minmax(0, 1fr) auto', lg: '15rem minmax(0, 1fr) auto' }}
      templateAreas={{
        base: open ? '"who actions" "bar bar" "details details"' : '"who actions" "bar bar"',
        lg: open ? '"who bar actions" ". details ."' : '"who bar actions"',
      }}
    >
      <Stack gridArea="who" gap="1" align="flex-start" minW="0">
        <Heading as="h3" size="lg" maxW="full" overflowWrap="anywhere">
          <chakra.button
            type="button"
            display="block"
            maxW="full"
            textAlign="start"
            cursor="pointer"
            truncate={!open}
            title={cycle.name}
            aria-expanded={open}
            aria-controls={open ? detailsId : undefined}
            onClick={onToggle}
          >
            {cycle.name}
          </chakra.button>
        </Heading>
        <EquipmentPreviewCard
          equipmentId={owner.id}
          kind={owner.kind}
          label={equipment}
          variant="chip"
          muted={inactive}
        />
      </Stack>
      <Box gridArea="bar" minW="0">
        <MaintenanceBar cycle={cycle} />
      </Box>
      <Popover.Root
        open={logging}
        onOpenChange={({ open: next }) => setLogging(next)}
        positioning={{
          placement: 'bottom-end',
          getAnchorRect: () => actions.current?.getBoundingClientRect() ?? null,
        }}
        lazyMount
        unmountOnExit
      >
        <Flex ref={actions} gridArea="actions" gap="1" justify="flex-end">
          {!inactive && (
            <Popover.Trigger asChild>
              <IconButton
                variant="outline"
                aria-label={logLabel}
                title={t('garage.maintenance.logService')}
              >
                <LuWrench aria-hidden />
              </IconButton>
            </Popover.Trigger>
          )}
          <ActionsMenu
            name={name}
            editLabel={t('garage.maintenance.editInterval')}
            deleteLabel={t('garage.maintenance.deleteInterval')}
            onLogService={inactive ? () => setLogging(true) : undefined}
            onEdit={() => onEdit(cycle)}
            onDelete={() => onDelete(cycle)}
          />
          <IconButton variant="ghost" tabIndex={-1} aria-hidden onClick={onToggle}>
            {open ? <LuChevronUp /> : <LuChevronDown />}
          </IconButton>
        </Flex>
        <Portal>
          <Popover.Positioner>
            <Popover.Content w="auto" aria-label={logLabel}>
              <Popover.Body>
                <ServicePopoverContent
                  cycle={cycle}
                  busy={busy}
                  onCancel={() => setLogging(false)}
                  onSave={(date) => onLogService(cycle, date, () => setLogging(false))}
                />
              </Popover.Body>
            </Popover.Content>
          </Popover.Positioner>
        </Portal>
      </Popover.Root>
      {open && (
        <Stack data-details gridArea="details" id={detailsId} gap="3" pb="2" minW="0" cursor="auto">
          <MaintenanceDates cycle={cycle} purchaseDate={owner.purchaseDate} />
          {cycle.status === 'UNKNOWN' && (
            <Text textStyle="sm" color="fg.muted">
              {t('garage.maintenance.unknownReason')}
            </Text>
          )}
          {cycle.description && (
            <Text textStyle="sm" whiteSpace="pre-line" overflowWrap="anywhere">
              {cycle.description}
            </Text>
          )}
        </Stack>
      )}
    </Grid>
  )
}

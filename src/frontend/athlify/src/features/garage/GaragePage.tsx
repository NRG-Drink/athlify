import {
  Alert,
  Badge,
  Button,
  Flex,
  Grid,
  Heading,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { IconType } from 'react-icons'
import {
  LuBike,
  LuCircleCheck,
  LuCircleHelp,
  LuClock3,
  LuGauge,
  LuPlus,
  LuTriangleAlert,
  LuWatch,
} from 'react-icons/lu'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Page, PageEmptyState } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFetchKey } from '../../relay/useFetchKey'
import { useFormat } from '../../i18n/useFormat'
import { vehicleLabel } from '../../lib/equipment'
import { BicycleCard } from './BicycleCard'
import {
  EquipmentFormDialog,
  type EquipmentDialog,
  type SavedEquipment,
} from './EquipmentFormDialog'
import type { PhotoChange } from './PhotoField'
import { GadgetTile } from './GadgetTile'
import { GarageSkeleton } from './GarageSkeleton'
import type { MaintenanceCycle } from './garageTypes'
import { MaintenanceFormDialog, type MaintenanceFormValues } from './MaintenanceFormDialog'
import { deleteVehiclePhoto, putVehiclePhoto } from './vehiclePhotoApi'
import { useGarageMutations } from './useGarageMutations'
import type { GaragePageQuery as GaragePageQueryType } from './__generated__/GaragePageQuery.graphql'

const pageQuery = graphql`
  query GaragePageQuery {
    tags(first: 200) {
      __id
      nodes {
        id
        name
      }
      pageInfo {
        hasNextPage
      }
    }
    vehicles(first: 200) {
      nodes {
        id
        uid
        hasPhoto
        brand
        model
        nickname
        purchaseDate
        deactivationDate
        description
        price
        source
        totalDistance
        tags {
          id
          name
        }
        maintenanceCycles {
          id
          name
          intervalDistance
          intervalDays
          lastServiceDate
          description
          distanceSinceService
          daysSinceService
          status
          vehicle {
            id
          }
          gadget {
            id
          }
        }
      }
      pageInfo {
        hasNextPage
      }
    }
    gadgets(first: 200) {
      nodes {
        id
        brand
        model
        nickname
        purchaseDate
        deactivationDate
        description
        price
        source
        tags {
          id
          name
        }
        vehicles {
          id
          nickname
          brand
          model
        }
        maintenanceCycles {
          id
          name
          intervalDistance
          intervalDays
          lastServiceDate
          description
          distanceSinceService
          daysSinceService
          status
          vehicle {
            id
          }
          gadget {
            id
          }
        }
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`

const freshData = { fetchPolicy: 'network-only' } as const
type DeleteTarget =
  | { kind: 'vehicle'; id: string; name: string }
  | { kind: 'gadget'; id: string; name: string }
  | { kind: 'maintenance'; id: string; name: string }

type GarageDialog = EquipmentDialog | { kind: 'maintenance'; item: MaintenanceCycle | null }

type PendingPhoto = { uid: string } & PhotoChange

const statusOrder: Record<string, number> = {
  DUE: 0,
  DUE_SOON: 1,
  UNKNOWN: 2,
  OK: 3,
  INACTIVE: 4,
}

const statusIcons: Record<string, IconType> = {
  OK: LuCircleCheck,
  DUE_SOON: LuClock3,
  DUE: LuTriangleAlert,
  UNKNOWN: LuCircleHelp,
  INACTIVE: LuGauge,
} as const

const statusColors: Record<string, string> = {
  OK: 'maintenance.ok',
  DUE_SOON: 'maintenance.dueSoon',
  DUE: 'maintenance.due',
  UNKNOWN: 'maintenance.unknown',
  INACTIVE: 'maintenance.inactive',
}

function GarageContent({ fetchKey, refresh }: { fetchKey: number; refresh: () => void }) {
  const { t } = useTranslation()
  const format = useFormat()
  const [dialog, setDialog] = useState<GarageDialog | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const addBicycleRef = useRef<HTMLButtonElement>(null)
  const addGadgetRef = useRef<HTMLButtonElement>(null)
  const focusAfterDeleteRef = useRef<HTMLButtonElement | null>(null)
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null)
  const [pendingPhoto, setPendingPhoto] = useState<PendingPhoto | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoVersion, setPhotoVersion] = useState(0)
  const mutations = useGarageMutations()
  const data = useLazyLoadQuery<GaragePageQueryType>(
    pageQuery,
    {},
    {
      ...freshData,
      fetchKey,
    },
  )

  if (!data.vehicles.nodes || !data.gadgets.nodes) {
    throw new Error('The Garage response is missing equipment.')
  }

  const vehicles = data.vehicles.nodes
  const gadgets = data.gadgets.nodes
  const cycles = [
    ...vehicles.flatMap((vehicle) =>
      vehicle.maintenanceCycles.map((cycle) => ({
        cycle,
        equipment: vehicleLabel(vehicle),
      })),
    ),
    ...gadgets.flatMap((gadget) =>
      gadget.maintenanceCycles.map((cycle) => ({
        cycle,
        equipment: vehicleLabel(gadget),
      })),
    ),
  ].sort((a, b) => (statusOrder[a.cycle.status] ?? 2) - (statusOrder[b.cycle.status] ?? 2))
  const selectedCycle =
    cycles.find(({ cycle }) => cycle.id === selectedCycleId) ?? cycles[0] ?? null
  const SelectedStatusIcon = selectedCycle
    ? (statusIcons[selectedCycle.cycle.status] ?? LuCircleHelp)
    : null

  const savePhoto = async ({ uid, photoFile, removePhoto }: PendingPhoto) => {
    if (!photoFile && !removePhoto) {
      setPendingPhoto(null)
      refresh()
      return
    }

    setPhotoBusy(true)
    try {
      if (photoFile) await putVehiclePhoto(uid, photoFile)
      else await deleteVehiclePhoto(uid)
      setPendingPhoto(null)
      setPhotoVersion((version) => version + 1)
      refresh()
    } catch {
      setPendingPhoto({ uid, photoFile, removePhoto })
      refresh()
    } finally {
      setPhotoBusy(false)
    }
  }

  const finishEquipment = (saved: SavedEquipment) => {
    setDialog(null)
    if (saved.kind === 'vehicle') void savePhoto(saved)
    else refresh()
  }

  const saveMaintenance = (values: MaintenanceFormValues) => {
    const input = {
      vehicleId: values.vehicleId || null,
      gadgetId: values.gadgetId || null,
      name: values.name,
      intervalDistance: values.intervalDistance ? Number(values.intervalDistance) : null,
      intervalDays: values.intervalDays ? Number(values.intervalDays) : null,
      lastServiceDate: values.lastServiceDate || null,
      description: values.description || null,
    }
    const onSaved = () => {
      setDialog(null)
      refresh()
    }
    if (dialog?.kind === 'maintenance' && dialog.item) {
      mutations.updateCycle(dialog.item.id, input, onSaved)
    } else {
      mutations.createCycle(input, onSaved)
    }
  }

  const askDelete = (target: DeleteTarget) => {
    focusAfterDeleteRef.current = null
    setDeleteTarget(target)
    setDeleteOpen(true)
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    const { kind, id } = deleteTarget
    const close = () => {
      const addButtons = { vehicle: addBicycleRef, gadget: addGadgetRef, maintenance: null }
      focusAfterDeleteRef.current = addButtons[kind]?.current ?? null
      setDeleteOpen(false)
      refresh()
    }
    if (kind === 'vehicle') mutations.deleteVehicle(id, close)
    if (kind === 'gadget') mutations.deleteGadget(id, close)
    if (kind === 'maintenance') mutations.deleteCycle(id, close)
  }

  const retryPhoto = async () => {
    if (!pendingPhoto) return
    await savePhoto(pendingPhoto)
  }

  return (
    <>
      <Stack gap="8">
        {pendingPhoto && (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>
                {t(
                  pendingPhoto.removePhoto
                    ? 'garage.photo.removeFailed'
                    : 'garage.photo.uploadFailed',
                )}
              </Alert.Description>
            </Alert.Content>
            <Button
              size="sm"
              variant="outline"
              loading={photoBusy}
              onClick={() => void retryPhoto()}
            >
              {t('garage.photo.retry')}
            </Button>
          </Alert.Root>
        )}

        <section aria-labelledby="garage-bicycles-heading">
          <Stack gap="4">
            <Flex align="center" justify="space-between" gap="4" wrap="wrap">
              <Heading id="garage-bicycles-heading" as="h2" size="xl">
                {t('garage.bicycles.title')}
              </Heading>
              <Button
                ref={addBicycleRef}
                onClick={() => setDialog({ kind: 'vehicle', item: null })}
              >
                <LuPlus aria-hidden />
                {t('garage.bicycles.add')}
              </Button>
            </Flex>
            {vehicles.length === 0 ? (
              <PageEmptyState
                icon={LuBike}
                title={t('garage.bicycles.emptyTitle')}
                message={t('garage.bicycles.emptyMessage')}
              />
            ) : (
              <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4" alignItems="start">
                {vehicles.map((bicycle) => (
                  <BicycleCard
                    key={bicycle.id}
                    bicycle={bicycle}
                    photoVersion={photoVersion}
                    onEdit={() => setDialog({ kind: 'vehicle', item: bicycle })}
                    onDelete={() =>
                      askDelete({ kind: 'vehicle', id: bicycle.id, name: vehicleLabel(bicycle) })
                    }
                  />
                ))}
              </SimpleGrid>
            )}
            {data.vehicles.pageInfo.hasNextPage && (
              <Text textStyle="sm" color="fg.muted">
                {t('garage.moreAvailable', { shown: vehicles.length })}
              </Text>
            )}
          </Stack>
        </section>

        <section aria-labelledby="garage-gadgets-heading">
          <Stack gap="4">
            <Flex align="center" justify="space-between" gap="4" wrap="wrap">
              <Heading id="garage-gadgets-heading" as="h2" size="xl">
                {t('garage.gadgets.title')}
              </Heading>
              <Button ref={addGadgetRef} onClick={() => setDialog({ kind: 'gadget', item: null })}>
                <LuPlus aria-hidden />
                {t('garage.gadgets.add')}
              </Button>
            </Flex>
            {gadgets.length === 0 ? (
              <PageEmptyState
                icon={LuWatch}
                title={t('garage.gadgets.emptyTitle')}
                message={t('garage.gadgets.emptyMessage')}
              />
            ) : (
              <SimpleGrid columns={{ base: 1, sm: 2, xl: 3 }} gap="3" alignItems="start">
                {gadgets.map((gadget) => (
                  <GadgetTile
                    key={gadget.id}
                    gadget={gadget}
                    onEdit={() => setDialog({ kind: 'gadget', item: gadget })}
                    onDelete={() =>
                      askDelete({ kind: 'gadget', id: gadget.id, name: vehicleLabel(gadget) })
                    }
                  />
                ))}
              </SimpleGrid>
            )}
            {data.gadgets.pageInfo.hasNextPage && (
              <Text textStyle="sm" color="fg.muted">
                {t('garage.gadgets.moreAvailable', { shown: gadgets.length })}
              </Text>
            )}
          </Stack>
        </section>

        <section aria-labelledby="garage-maintenance-heading">
          <Stack gap="4">
            <Flex align="center" justify="space-between" gap="4" wrap="wrap">
              <Heading id="garage-maintenance-heading" as="h2" size="xl">
                {t('garage.maintenance.title')}
              </Heading>
              <Button
                onClick={() => setDialog({ kind: 'maintenance', item: null })}
                disabled={vehicles.length + gadgets.length === 0}
              >
                <LuPlus aria-hidden />
                {t('garage.maintenance.add')}
              </Button>
            </Flex>
            {cycles.length === 0 ? (
              <PageEmptyState
                icon={LuGauge}
                title={t('garage.maintenance.emptyTitle')}
                message={t('garage.maintenance.emptyMessage')}
              />
            ) : (
              <SimpleGrid columns={{ base: 1, lg: 2 }} gap="4" alignItems="start">
                <Stack as="ul" role="list" gap="2" listStyleType="none">
                  {cycles.map(({ cycle, equipment }) => {
                    const StatusIcon = statusIcons[cycle.status] ?? LuCircleHelp
                    return (
                      <li key={cycle.id}>
                        <Button
                          w="full"
                          h="auto"
                          justifyContent="space-between"
                          whiteSpace="normal"
                          textAlign="left"
                          variant={selectedCycle?.cycle.id === cycle.id ? 'subtle' : 'outline'}
                          aria-pressed={selectedCycle?.cycle.id === cycle.id}
                          onClick={() => setSelectedCycleId(cycle.id)}
                        >
                          <Stack gap="1" align="start">
                            <Text fontWeight="semibold">{cycle.name}</Text>
                            <Text textStyle="sm" color="fg.muted">
                              {equipment}
                            </Text>
                          </Stack>
                          <Badge
                            bg={`${statusColors[cycle.status] ?? 'maintenance.unknown'}.subtle`}
                            color={`${statusColors[cycle.status] ?? 'maintenance.unknown'}.fg`}
                            flexShrink="0"
                          >
                            <StatusIcon aria-hidden />
                            {t(`garage.status.${cycle.status}`, {
                              defaultValue: t('garage.status.UNKNOWN'),
                            })}
                          </Badge>
                        </Button>
                      </li>
                    )
                  })}
                </Stack>
                {selectedCycle && (
                  <Grid
                    gap="4"
                    p="4"
                    bg="bg.panel"
                    borderWidth="1px"
                    borderColor="border"
                    borderRadius="l3"
                  >
                    <Flex align="center" justify="space-between" gap="2" wrap="wrap">
                      <Heading as="h3" size="lg">
                        {selectedCycle.cycle.name}
                      </Heading>
                      <Badge
                        bg={`${statusColors[selectedCycle.cycle.status] ?? 'maintenance.unknown'}.subtle`}
                        color={`${statusColors[selectedCycle.cycle.status] ?? 'maintenance.unknown'}.fg`}
                      >
                        {SelectedStatusIcon && <SelectedStatusIcon aria-hidden />}
                        {t(`garage.status.${selectedCycle.cycle.status}`, {
                          defaultValue: t('garage.status.UNKNOWN'),
                        })}
                      </Badge>
                    </Flex>
                    <Text color="fg.muted">{selectedCycle.equipment}</Text>
                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap="3">
                      <Text>
                        {t('garage.maintenance.distanceSinceService', {
                          distance:
                            selectedCycle.cycle.distanceSinceService == null
                              ? '—'
                              : format.number(selectedCycle.cycle.distanceSinceService, 1),
                        })}
                      </Text>
                      <Text>
                        {t('garage.maintenance.daysSinceService', {
                          days: selectedCycle.cycle.daysSinceService ?? '—',
                        })}
                      </Text>
                      <Text>
                        {t('garage.maintenance.intervalDistance', {
                          distance:
                            selectedCycle.cycle.intervalDistance == null
                              ? '—'
                              : format.number(selectedCycle.cycle.intervalDistance, 1),
                        })}
                      </Text>
                      <Text>
                        {t('garage.maintenance.intervalDays', {
                          days: selectedCycle.cycle.intervalDays ?? '—',
                        })}
                      </Text>
                    </SimpleGrid>
                    <Text textStyle="sm" color="fg.muted">
                      {selectedCycle.cycle.lastServiceDate
                        ? t('garage.maintenance.lastServiceDate', {
                            date: format.date(selectedCycle.cycle.lastServiceDate),
                          })
                        : t('garage.maintenance.lastServiceDateMissing')}
                    </Text>
                    {selectedCycle.cycle.description && (
                      <Text>{selectedCycle.cycle.description}</Text>
                    )}
                    <Flex gap="2" wrap="wrap">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setDialog({ kind: 'maintenance', item: selectedCycle.cycle })
                        }
                      >
                        {t('garage.actions.edit')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          askDelete({
                            kind: 'maintenance',
                            id: selectedCycle.cycle.id,
                            name: selectedCycle.cycle.name,
                          })
                        }
                      >
                        {t('garage.actions.delete')}
                      </Button>
                    </Flex>
                  </Grid>
                )}
              </SimpleGrid>
            )}
          </Stack>
        </section>
      </Stack>

      {dialog && dialog.kind !== 'maintenance' && (
        <EquipmentFormDialog
          key={`${dialog.kind}:${dialog.item?.id ?? 'new'}`}
          dialog={dialog}
          vehicles={vehicles}
          hasMoreVehicles={data.vehicles.pageInfo.hasNextPage}
          tags={data.tags}
          onClose={() => setDialog(null)}
          onSaved={finishEquipment}
        />
      )}
      {dialog?.kind === 'maintenance' && (
        <MaintenanceFormDialog
          key={dialog.item?.id ?? 'new'}
          cycle={dialog.item}
          vehicles={vehicles}
          gadgets={gadgets}
          busy={mutations.isSaving}
          onClose={() => setDialog(null)}
          onSave={saveMaintenance}
        />
      )}
      {deleteTarget && (
        <ConfirmDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={t(`garage.delete.${deleteTarget.kind}.title`)}
          description={t(`garage.delete.${deleteTarget.kind}.description`, {
            name: deleteTarget.name,
          })}
          confirmLabel={t('garage.actions.delete')}
          busy={mutations.isDeleting}
          onConfirm={confirmDelete}
          finalFocusEl={() => focusAfterDeleteRef.current}
        />
      )}
    </>
  )
}

export function GaragePage() {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()

  return (
    <Page title={t('nav.garage')}>
      <QueryBoundary
        onRetry={retry}
        fallback={<GarageSkeleton />}
        errorMessage={t('garage.loadFailed')}
      >
        <GarageContent fetchKey={fetchKey} refresh={retry} />
      </QueryBoundary>
    </Page>
  )
}

import {
  Alert,
  Button,
  Collapsible,
  Flex,
  Heading,
  Menu,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBike, LuGauge, LuPlus, LuWatch } from 'react-icons/lu'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Page, PageEmptyState } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFetchKey } from '../../relay/useFetchKey'
import { FoldIndicator } from '../../components/FoldIndicator'
import { isDeactivated, vehicleLabel } from '../../lib/equipment'
import { localDateKey } from '../../lib/period'
import { BicycleGrid } from './BicycleGrid'
import {
  EquipmentFormDialog,
  type EquipmentDialog,
  type SavedEquipment,
} from './EquipmentFormDialog'
import type { PhotoChange } from './PhotoField'
import { GadgetList } from './GadgetList'
import { GarageSkeleton } from './GarageSkeleton'
import type { Gadget, MaintenanceCycle, Vehicle } from './garageTypes'
import { maintenanceEntries, type MaintenanceEntry } from './maintenance'
import { MaintenanceList } from './MaintenanceList'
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

function GarageContent({ fetchKey, refresh }: { fetchKey: number; refresh: () => void }) {
  const { t } = useTranslation()
  const [dialog, setDialog] = useState<GarageDialog | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const addRef = useRef<HTMLButtonElement>(null)
  const focusAfterDeleteRef = useRef<HTMLButtonElement | null>(null)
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
  const cycles = maintenanceEntries(vehicles, gadgets)
  const today = localDateKey(new Date())
  const retired = (item: Vehicle | Gadget) => isDeactivated(item, today)
  const activeVehicles = vehicles.filter((item) => !retired(item))
  const activeGadgets = gadgets.filter((item) => !retired(item))
  const retiredVehicles = vehicles.filter(retired)
  const retiredGadgets = gadgets.filter(retired)
  const retiredCount = retiredVehicles.length + retiredGadgets.length
  const hasEquipment = vehicles.length + gadgets.length > 0
  const countOf = (status: string) => cycles.filter(({ cycle }) => cycle.status === status).length
  const summary = [
    t('garage.summary.due', { count: countOf('DUE') }),
    t('garage.summary.dueSoon', { count: countOf('DUE_SOON') }),
    t('garage.summary.bicycles', { count: activeVehicles.length }),
    t('garage.summary.gadgets', { count: activeGadgets.length }),
  ].join(' · ')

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

  const logService = ({ cycle }: MaintenanceEntry, date: string, onSaved: () => void) => {
    const input = {
      vehicleId: cycle.vehicle?.id ?? null,
      gadgetId: cycle.gadget?.id ?? null,
      name: cycle.name,
      intervalDistance: cycle.intervalDistance,
      intervalDays: cycle.intervalDays,
      lastServiceDate: date,
      description: cycle.description,
    }
    mutations.updateCycle(cycle.id, input, () => {
      onSaved()
      refresh()
    })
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
      focusAfterDeleteRef.current = addRef.current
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

  const addBicycle = () => setDialog({ kind: 'vehicle', item: null })
  const addGadget = () => setDialog({ kind: 'gadget', item: null })
  const addCycle = () => setDialog({ kind: 'maintenance', item: null })
  const addButton = (label: string, onClick: () => void) => (
    <Button onClick={onClick}>
      <LuPlus aria-hidden />
      {label}
    </Button>
  )
  const editBicycle = (item: Vehicle) => setDialog({ kind: 'vehicle', item })
  const editGadget = (item: Gadget) => setDialog({ kind: 'gadget', item })
  const deleteBicycle = (item: Vehicle) =>
    askDelete({ kind: 'vehicle', id: item.id, name: vehicleLabel(item) })
  const deleteGadget = (item: Gadget) =>
    askDelete({ kind: 'gadget', id: item.id, name: vehicleLabel(item) })

  return (
    <>
      <Stack gap="8">
        <Flex justify="space-between" align="center" gap="4" wrap="wrap">
          <Text color="fg.muted">{summary}</Text>
          <Menu.Root positioning={{ placement: 'bottom-end' }} lazyMount unmountOnExit>
            <Menu.Trigger asChild>
              <Button ref={addRef}>
                <LuPlus aria-hidden />
                {t('garage.add')}
              </Button>
            </Menu.Trigger>
            <Portal>
              <Menu.Positioner>
                <Menu.Content colorPalette="brand">
                  <Menu.Item value="vehicle" onClick={addBicycle}>
                    {t('garage.bicycles.add')}
                  </Menu.Item>
                  <Menu.Item value="gadget" onClick={addGadget}>
                    {t('garage.gadgets.add')}
                  </Menu.Item>
                  <Menu.Item value="maintenance" disabled={!hasEquipment} onClick={addCycle}>
                    {t('garage.maintenance.add')}
                  </Menu.Item>
                </Menu.Content>
              </Menu.Positioner>
            </Portal>
          </Menu.Root>
        </Flex>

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

        <section aria-labelledby="garage-maintenance-heading">
          <Stack gap="4">
            <Heading id="garage-maintenance-heading" as="h2" size="xl">
              {t('garage.maintenance.title')}
            </Heading>
            {cycles.length === 0 ? (
              <PageEmptyState
                icon={LuGauge}
                title={t('garage.maintenance.emptyTitle')}
                message={t('garage.maintenance.emptyMessage')}
                action={hasEquipment ? addButton(t('garage.maintenance.add'), addCycle) : undefined}
              />
            ) : (
              <MaintenanceList
                entries={cycles}
                busy={mutations.isSaving}
                onLogService={logService}
                onEdit={({ cycle }) => setDialog({ kind: 'maintenance', item: cycle })}
                onDelete={({ cycle }) =>
                  askDelete({ kind: 'maintenance', id: cycle.id, name: cycle.name })
                }
              />
            )}
          </Stack>
        </section>

        <section aria-labelledby="garage-bicycles-heading">
          <Stack gap="4">
            <Heading id="garage-bicycles-heading" as="h2" size="xl">
              {t('garage.bicycles.title')}
            </Heading>
            {vehicles.length === 0 ? (
              <PageEmptyState
                icon={LuBike}
                title={t('garage.bicycles.emptyTitle')}
                message={t('garage.bicycles.emptyMessage')}
                action={addButton(t('garage.bicycles.add'), addBicycle)}
              />
            ) : (
              <BicycleGrid
                items={activeVehicles}
                photoVersion={photoVersion}
                onEdit={editBicycle}
                onDelete={deleteBicycle}
              />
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
            <Heading id="garage-gadgets-heading" as="h2" size="xl">
              {t('garage.gadgets.title')}
            </Heading>
            {gadgets.length === 0 ? (
              <PageEmptyState
                icon={LuWatch}
                title={t('garage.gadgets.emptyTitle')}
                message={t('garage.gadgets.emptyMessage')}
                action={addButton(t('garage.gadgets.add'), addGadget)}
              />
            ) : (
              activeGadgets.length > 0 && (
                <GadgetList items={activeGadgets} onEdit={editGadget} onDelete={deleteGadget} />
              )
            )}
            {data.gadgets.pageInfo.hasNextPage && (
              <Text textStyle="sm" color="fg.muted">
                {t('garage.gadgets.moreAvailable', { shown: gadgets.length })}
              </Text>
            )}
          </Stack>
        </section>

        {retiredCount > 0 && (
          <Collapsible.Root lazyMount unmountOnExit>
            <Collapsible.Trigger asChild>
              <Button variant="ghost">
                <FoldIndicator />
                {t('garage.retired', { count: retiredCount })}
              </Button>
            </Collapsible.Trigger>
            <Collapsible.Content>
              <Stack gap="4" pt="4">
                {retiredVehicles.length > 0 && (
                  <BicycleGrid
                    items={retiredVehicles}
                    photoVersion={photoVersion}
                    onEdit={editBicycle}
                    onDelete={deleteBicycle}
                  />
                )}
                {retiredGadgets.length > 0 && (
                  <GadgetList items={retiredGadgets} onEdit={editGadget} onDelete={deleteGadget} />
                )}
              </Stack>
            </Collapsible.Content>
          </Collapsible.Root>
        )}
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

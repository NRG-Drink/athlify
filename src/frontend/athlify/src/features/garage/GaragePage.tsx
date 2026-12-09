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
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { LuBike, LuGauge, LuPlus, LuWatch } from 'react-icons/lu'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Page, PageEmptyState } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFetchKey } from '../../relay/useFetchKey'
import { useRefetchOnFocus } from '../../relay/useRefetchOnFocus'
import { FoldIndicator } from '../../components/FoldIndicator'
import { isDeactivated, equipmentLabel } from '../../lib/equipment'
import { maintenanceEvents } from '../../lib/maintenanceEvents'
import { localDateKey } from '../../lib/period'
import { BicycleGrid } from './BicycleGrid'
import {
  EquipmentFormDialog,
  type EquipmentDialog,
  type SavedEquipment,
} from './EquipmentFormDialog'
import type { PhotoChange } from './PhotoField'
import { withEquipmentFields } from './garageEquipmentFields'
import { GadgetList } from './GadgetList'
import { GarageSkeleton } from './GarageSkeleton'
import {
  isGadget,
  kindOf,
  type EquipmentItem,
  type EquipmentKind,
  type MaintenanceCycle,
} from './garageTypes'
import { maintenanceEntries, type MaintenanceEntry } from './maintenance'
import { MaintenanceList } from './MaintenanceList'
import { MaintenanceFormDialog } from './MaintenanceFormDialog'
import { serviceInput } from './maintenanceValues'
import { deleteBikePhoto, putBikePhoto } from './bikePhotoApi'
import { useGarageMutations } from './useGarageMutations'
import type { GaragePageQuery as GaragePageQueryType } from './__generated__/GaragePageQuery.graphql'

const pageQuery = graphql`
  query GaragePageQuery {
    tags(first: 200) {
      __id
      nodes {
        id
        name
        color
      }
      pageInfo {
        hasNextPage
      }
    }
    bikes(first: 200) {
      nodes {
        ...garageEquipmentFields_item
        uid
        hasPhoto
        totalDistance
      }
      pageInfo {
        hasNextPage
      }
    }
    gadgets(first: 200) {
      nodes {
        ...garageEquipmentFields_item
        totalDistance
        bikes {
          id
          nickname
          brand
          model
        }
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`

const freshData = { fetchPolicy: 'network-only' } as const
interface DeleteTarget {
  kind: EquipmentKind | 'maintenance'
  id: string
  name: string
}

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
  useRefetchOnFocus(pageQuery)
  const [searchParams] = useSearchParams()
  const linkedId = searchParams.get('equipment')
  const linkedSection = searchParams.get('section')

  useEffect(() => {
    if (!linkedId) return
    if (linkedSection === 'maintenance') {
      document.getElementById('garage-maintenance-heading')?.scrollIntoView({ block: 'start' })
      return
    }
    const element = Array.from(document.querySelectorAll('[data-equipment-id]')).find(
      (candidate) => candidate.getAttribute('data-equipment-id') === linkedId,
    )
    element?.scrollIntoView({ block: 'center' })
  }, [linkedId, linkedSection])

  if (!data.bikes.nodes || !data.gadgets.nodes) {
    throw new Error('The Garage response is missing equipment.')
  }

  const bikes = data.bikes.nodes.map(withEquipmentFields)
  const gadgets = data.gadgets.nodes.map(withEquipmentFields)
  const cycles = maintenanceEntries([...bikes, ...gadgets])
  const today = localDateKey(new Date())
  const retired = (item: EquipmentItem) => isDeactivated(item, today)
  const activeBikes = bikes.filter((item) => !retired(item))
  const activeGadgets = gadgets.filter((item) => !retired(item))
  const retiredBikes = bikes.filter(retired)
  const retiredGadgets = gadgets.filter(retired)
  const retiredCount = retiredBikes.length + retiredGadgets.length
  const linkedItem = [...bikes, ...gadgets].find((item) => item.id === linkedId)
  const highlightedId = linkedItem?.id ?? null
  const linkedIsRetired = linkedItem !== undefined && retired(linkedItem)
  const hasEquipment = bikes.length + gadgets.length > 0
  const countOf = (status: string) => cycles.filter(({ cycle }) => cycle.status === status).length
  const summary = [
    t('garage.summary.due', { count: countOf('DUE') }),
    t('garage.summary.dueSoon', { count: countOf('DUE_SOON') }),
    t('garage.summary.bicycles', { count: activeBikes.length }),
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
      if (photoFile) await putBikePhoto(uid, photoFile)
      else await deleteBikePhoto(uid)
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
    if (saved.kind === 'bike') void savePhoto(saved)
    else refresh()
  }

  const finishMaintenance = () => {
    setDialog(null)
    refresh()
  }

  const logService = ({ cycle }: MaintenanceEntry, date: string, onSaved: () => void) => {
    mutations.updateCycle(cycle.id, serviceInput(cycle, date), {
      onSuccess: () => {
        onSaved()
        refresh()
      },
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
    if (kind === 'maintenance') mutations.deleteCycle(id, close)
    else mutations.deleteEquipment(kind, id, close)
  }

  const retryPhoto = async () => {
    if (!pendingPhoto) return
    await savePhoto(pendingPhoto)
  }

  const addBicycle = () => setDialog({ kind: 'bike', item: null })
  const addGadget = () => setDialog({ kind: 'gadget', item: null })
  const addCycle = () => setDialog({ kind: 'maintenance', item: null })
  const addButton = (label: string, onClick: () => void) => (
    <Button onClick={onClick}>
      <LuPlus aria-hidden />
      {label}
    </Button>
  )
  const editEquipment = (item: EquipmentItem) =>
    setDialog(isGadget(item) ? { kind: 'gadget', item } : { kind: 'bike', item })
  const deleteEquipment = (item: EquipmentItem) =>
    askDelete({ kind: kindOf(item), id: item.id, name: equipmentLabel(item) })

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
                  <Menu.Item value="bike" onClick={addBicycle}>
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
            {bikes.length === 0 ? (
              <PageEmptyState
                icon={LuBike}
                title={t('garage.bicycles.emptyTitle')}
                message={t('garage.bicycles.emptyMessage')}
                action={addButton(t('garage.bicycles.add'), addBicycle)}
              />
            ) : (
              <BicycleGrid
                items={activeBikes}
                gadgets={activeGadgets}
                photoVersion={photoVersion}
                highlightedId={highlightedId}
                onEdit={editEquipment}
                onDelete={deleteEquipment}
              />
            )}
            {data.bikes.pageInfo.hasNextPage && (
              <Text textStyle="sm" color="fg.muted">
                {t('garage.moreAvailable', { shown: bikes.length })}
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
                <GadgetList
                  items={activeGadgets}
                  highlightedId={highlightedId}
                  onEdit={editEquipment}
                  onDelete={deleteEquipment}
                />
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
          <Collapsible.Root
            key={linkedIsRetired ? highlightedId : 'retired'}
            defaultOpen={linkedIsRetired}
            lazyMount
            unmountOnExit
          >
            <Collapsible.Trigger asChild>
              <Button variant="ghost">
                <FoldIndicator />
                {t('garage.retired', { count: retiredCount })}
              </Button>
            </Collapsible.Trigger>
            <Collapsible.Content>
              <Stack gap="4" pt="4">
                {retiredBikes.length > 0 && (
                  <BicycleGrid
                    items={retiredBikes}
                    gadgets={activeGadgets}
                    photoVersion={photoVersion}
                    highlightedId={highlightedId}
                    onEdit={editEquipment}
                    onDelete={deleteEquipment}
                  />
                )}
                {retiredGadgets.length > 0 && (
                  <GadgetList
                    items={retiredGadgets}
                    highlightedId={highlightedId}
                    onEdit={editEquipment}
                    onDelete={deleteEquipment}
                  />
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
          bikes={bikes}
          hasMoreBikes={data.bikes.pageInfo.hasNextPage}
          tags={data.tags}
          onClose={() => setDialog(null)}
          onSaved={finishEquipment}
        />
      )}
      {dialog?.kind === 'maintenance' && (
        <MaintenanceFormDialog
          key={dialog.item?.id ?? 'new'}
          cycle={dialog.item}
          bikes={bikes}
          gadgets={gadgets}
          onClose={() => setDialog(null)}
          onSaved={finishMaintenance}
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

  const refreshAfterChange = () => {
    retry()
    maintenanceEvents.dispatchEvent(new Event('changed'))
  }

  return (
    <Page title={t('nav.garage')}>
      <QueryBoundary
        onRetry={retry}
        fallback={<GarageSkeleton />}
        errorMessage={t('garage.loadFailed')}
      >
        <GarageContent fetchKey={fetchKey} refresh={refreshAfterChange} />
      </QueryBoundary>
    </Page>
  )
}

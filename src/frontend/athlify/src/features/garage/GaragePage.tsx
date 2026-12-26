import { Stack } from '@chakra-ui/react'
import { startTransition, useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Page } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFetchKey } from '../../relay/useFetchKey'
import { useRefetchOnFocus } from '../../relay/useRefetchOnFocus'
import { isDeactivated, equipmentLabel } from '../../lib/equipment'
import { maintenanceEvents } from '../../lib/maintenanceEvents'
import { paths } from '../../navigation/paths'
import { localDateKey } from '../../lib/period'
import {
  EquipmentFormDialog,
  type EquipmentDialog,
  type SavedEquipment,
} from './EquipmentFormDialog'
import type { PhotoChange } from './PhotoField'
import { withEquipmentFields } from './garageEquipmentFields'
import { GADGET_PAGE_SIZE } from './GadgetGrid'
import { GarageBikes } from './GarageBikes'
import { GarageGadgets } from './GarageGadgets'
import { GarageMaintenance } from './GarageMaintenance'
import { GarageShowroom } from './GarageShowroom'
import { EquipmentPanel } from './EquipmentPanel'
import { MountDialog } from './MountDialog'
import { toEquipmentInput, toEquipmentValues } from './equipmentValues'
import { useShowroomNavigation } from './useShowroomNavigation'
import { GarageSkeleton } from './GarageSkeleton'
import {
  isGadget,
  kindOf,
  MAX_PAGE_SIZE,
  type EquipmentItem,
  type EquipmentKind,
  type MaintenanceCycle,
} from './garageTypes'
import { MaintenanceFormDialog } from './MaintenanceFormDialog'
import { MAINTENANCE_PAGE_SIZE } from './MaintenanceList'
import { equipmentValue, serviceInput } from './maintenanceValues'
import { PhotoRetryAlert } from './PhotoRetryAlert'
import { deleteEquipmentPhoto, putEquipmentPhoto } from './equipmentPhotoApi'
import { useGarageMutations } from './useGarageMutations'
import type { GaragePageQuery as GaragePageQueryType } from './__generated__/GaragePageQuery.graphql'

const pageQuery = graphql`
  query GaragePageQuery($gridCount: Int!, $today: LocalDate!) {
    ...GadgetGrid_query @arguments(count: $gridCount, today: $today)
    inactiveCycles: maintenanceCycles(first: 1, status: [INACTIVE]) {
      totalCount
    }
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
        totalTime
      }
      pageInfo {
        hasNextPage
      }
    }
    gadgets(first: 200) {
      nodes {
        ...garageEquipmentFields_item
        uid
        hasPhoto
        totalDistance
        totalTime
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

type GarageDialog =
  EquipmentDialog | { kind: 'maintenance'; item: MaintenanceCycle | null } | { kind: 'mount' }

type PendingPhoto = { kind: EquipmentKind; uid: string } & PhotoChange

interface GarageContentProps {
  fetchKey: number
  refresh: () => void
}

function GarageContent({ fetchKey, refresh }: GarageContentProps) {
  const { t } = useTranslation()
  const [dialog, setDialog] = useState<GarageDialog | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const addBikeRef = useRef<HTMLButtonElement>(null)
  const addGadgetRef = useRef<HTMLButtonElement>(null)
  const addCycleRef = useRef<HTMLButtonElement>(null)
  const loadedGadgets = useRef(GADGET_PAGE_SIZE)
  const [gridCount, setGridCount] = useState(GADGET_PAGE_SIZE)
  const loadedCycles = useRef(MAINTENANCE_PAGE_SIZE)
  const [cycleCount, setCycleCount] = useState(MAINTENANCE_PAGE_SIZE)
  const focusAfterDeleteRef = useRef<RefObject<HTMLElement | null> | null>(null)
  const [retiredBikesShown, setRetiredBikesShown] = useState(false)
  const [retiredGadgetsShown, setRetiredGadgetsShown] = useState(false)
  const [inactiveShown, setInactiveShown] = useState(false)
  const [relatedShown, setRelatedShown] = useState(true)
  const [pendingPhoto, setPendingPhoto] = useState<PendingPhoto | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoVersion, setPhotoVersion] = useState(0)
  const mutations = useGarageMutations()
  const today = localDateKey(new Date())
  const data = useLazyLoadQuery<GaragePageQueryType>(
    pageQuery,
    { gridCount, today },
    {
      ...freshData,
      fetchKey,
    },
  )
  const loadedCount = () =>
    Math.min(Math.max(loadedGadgets.current, GADGET_PAGE_SIZE), MAX_PAGE_SIZE)
  const loadedCycleCount = () =>
    Math.min(Math.max(loadedCycles.current, MAINTENANCE_PAGE_SIZE), MAX_PAGE_SIZE)
  useRefetchOnFocus(pageQuery, () => ({
    gridCount: loadedCount(),
    today: localDateKey(new Date()),
  }))
  const reportLoadedGadgets = useCallback((count: number) => {
    loadedGadgets.current = count
  }, [])
  const reportLoadedCycles = useCallback((count: number) => {
    loadedCycles.current = count
  }, [])
  const reload = () => {
    startTransition(() => {
      setGridCount(loadedCount())
      setCycleCount(loadedCycleCount())
      refresh()
    })
  }
  const [searchParams] = useSearchParams()
  const { pathname, search } = useLocation()
  const inShowroom = pathname === paths.garageShowroom
  const linkedId = searchParams.get('equipment')
  const linkedSection = searchParams.get('section')

  const bikes = (data.bikes.nodes ?? []).map(withEquipmentFields)
  const gadgets = (data.gadgets.nodes ?? []).map(withEquipmentFields)
  const retired = (item: EquipmentItem) => isDeactivated(item, today)
  const activeBikes = bikes.filter((item) => !retired(item))
  const activeGadgets = gadgets.filter((item) => !retired(item))
  const retiredBikes = bikes.filter(retired)
  const retiredGadgets = gadgets.filter(retired)
  const linkedItem = inShowroom
    ? [...bikes, ...gadgets].find((item) => item.id === linkedId)
    : undefined
  const hasEquipment = bikes.length + gadgets.length > 0
  const focusedId = linkedItem?.id ?? null
  const showroom = useShowroomNavigation(focusedId)

  useEffect(() => {
    if (!focusedId || linkedSection !== 'maintenance') return
    document.getElementById('garage-maintenance-heading')?.scrollIntoView({ block: 'start' })
  }, [focusedId, linkedSection])

  if (!data.bikes.nodes || !data.gadgets.nodes) {
    throw new Error('The Garage response is missing equipment.')
  }

  if (!inShowroom && linkedId) {
    return <Navigate to={{ pathname: paths.garageShowroom, search }} replace />
  }
  if (inShowroom && !linkedItem) return <Navigate to={paths.garage} replace />

  const savePhoto = async ({ kind, uid, photoFile, removePhoto }: PendingPhoto) => {
    if (!photoFile && !removePhoto) {
      setPendingPhoto(null)
      reload()
      return
    }

    setPhotoBusy(true)
    try {
      if (photoFile) await putEquipmentPhoto(kind, uid, photoFile)
      else await deleteEquipmentPhoto(kind, uid)
      setPendingPhoto(null)
      setPhotoVersion((version) => version + 1)
      reload()
    } catch {
      setPendingPhoto({ kind, uid, photoFile, removePhoto })
      reload()
    } finally {
      setPhotoBusy(false)
    }
  }

  const finishEquipment = (saved: SavedEquipment) => {
    setDialog(null)
    void savePhoto(saved)
  }

  const finishMaintenance = () => {
    setDialog(null)
    reload()
  }

  const logService = (cycle: MaintenanceCycle, date: string, onSaved: () => void) => {
    mutations.updateCycle(cycle.id, serviceInput(cycle, date), {
      quiet: true,
      onSuccess: () => {
        onSaved()
        reload()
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
      const addRefOf = { bike: addBikeRef, gadget: addGadgetRef, maintenance: addCycleRef }
      focusAfterDeleteRef.current = addRefOf[kind]
      if (id === focusedId) showroom.leave()
      setDialog(null)
      setDeleteOpen(false)
      reload()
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
  const openEquipment = (item: EquipmentItem) => showroom.open(item.id)
  const takeOutOfService = (item: EquipmentItem) =>
    mutations.saveEquipment(
      {
        kind: kindOf(item),
        id: item.id,
        input: { ...toEquipmentInput(toEquipmentValues(item)), deactivationDate: today },
        bikeIds: isGadget(item) ? item.bikes.map((bike) => bike.id) : [],
        gadgetIds: isGadget(item) ? [] : (item.gadgets ?? []).map((gadget) => gadget.id),
      },
      { onSuccess: reload },
    )
  const editEquipment = (item: EquipmentItem) =>
    setDialog(isGadget(item) ? { kind: 'gadget', item } : { kind: 'bike', item })
  const deleteEquipment = (item: EquipmentItem) =>
    askDelete({ kind: kindOf(item), id: item.id, name: equipmentLabel(item) })
  const deleteCycle = ({ id, name }: MaintenanceCycle) =>
    askDelete({ kind: 'maintenance', id, name })

  const maintenance = (focused?: EquipmentItem) => {
    const relatedTo = (item: EquipmentItem) =>
      isGadget(item)
        ? activeBikes.filter((bike) => item.bikes.some(({ id }) => id === bike.id))
        : activeGadgets.filter((gadget) => gadget.bikes.some(({ id }) => id === item.id))
    const related = focused ? relatedTo(focused) : []

    return (
      <GarageMaintenance
        related={
          focused && related.length > 0
            ? {
                kind: kindOf(related[0]),
                shown: relatedShown,
                onToggle: () => setRelatedShown((shown) => !shown),
              }
            : undefined
        }
        focus={focused && { kind: kindOf(focused), id: focused.id, name: equipmentLabel(focused) }}
        inactiveCount={data.inactiveCycles.totalCount}
        count={cycleCount}
        fetchKey={fetchKey}
        onLoaded={reportLoadedCycles}
        onRetry={refresh}
        showInactive={inactiveShown}
        onToggleInactive={() => setInactiveShown((shown) => !shown)}
        canAdd={hasEquipment}
        addRef={addCycleRef}
        busy={mutations.isSaving}
        onAdd={addCycle}
        onLogService={logService}
        onEdit={(cycle) => setDialog({ kind: 'maintenance', item: cycle })}
        onDelete={deleteCycle}
      />
    )
  }

  return (
    <>
      <Stack gap={{ base: '6', md: '3' }}>
        {pendingPhoto && (
          <PhotoRetryAlert
            kind={pendingPhoto.kind}
            removal={pendingPhoto.removePhoto}
            busy={photoBusy}
            onRetry={() => void retryPhoto()}
          />
        )}

        {linkedItem ? (
          <GarageShowroom
            item={linkedItem}
            bikes={bikes}
            gadgets={gadgets}
            photoVersion={photoVersion}
            onBack={showroom.back}
            onOpen={showroom.open}
            onEdit={editEquipment}
            onMount={() => setDialog({ kind: 'mount' })}
            panel={
              <EquipmentPanel
                item={linkedItem}
                photoVersion={photoVersion}
                keepScroll={linkedSection === 'maintenance'}
                busy={photoBusy || mutations.isSaving}
                onEdit={() => editEquipment(linkedItem)}
                onTakeOutOfService={() => takeOutOfService(linkedItem)}
                onDelete={() => deleteEquipment(linkedItem)}
              />
            }
            maintenance={maintenance(linkedItem)}
          />
        ) : (
          <>
            <GarageBikes
              active={activeBikes}
              retired={retiredBikes}
              gadgets={activeGadgets}
              photoVersion={photoVersion}
              showRetired={retiredBikesShown}
              onToggleRetired={() => setRetiredBikesShown((shown) => !shown)}
              hasMore={data.bikes.pageInfo.hasNextPage}
              addRef={addBikeRef}
              onAdd={addBicycle}
              onOpen={openEquipment}
              onEdit={editEquipment}
            />

            <GarageGadgets
              photoVersion={photoVersion}
              query={data}
              active={activeGadgets}
              retired={retiredGadgets}
              showRetired={retiredGadgetsShown}
              onToggleRetired={() => setRetiredGadgetsShown((shown) => !shown)}
              addRef={addGadgetRef}
              onAdd={addGadget}
              onOpen={openEquipment}
              onEdit={editEquipment}
              onLoaded={reportLoadedGadgets}
            />

            {maintenance()}
          </>
        )}
      </Stack>

      {dialog && dialog.kind !== 'maintenance' && dialog.kind !== 'mount' && (
        <EquipmentFormDialog
          key={`${dialog.kind}:${dialog.item?.id ?? 'new'}`}
          dialog={dialog}
          hidden={deleteOpen}
          bikes={bikes}
          hasMoreBikes={data.bikes.pageInfo.hasNextPage}
          gadgets={gadgets}
          hasMoreGadgets={data.gadgets.pageInfo.hasNextPage}
          tags={data.tags}
          onClose={() => setDialog(null)}
          onDelete={() => dialog.item && deleteEquipment(dialog.item)}
          onSaved={finishEquipment}
        />
      )}
      {dialog?.kind === 'maintenance' && (
        <MaintenanceFormDialog
          key={dialog.item?.id ?? 'new'}
          cycle={dialog.item}
          equipment={linkedItem && equipmentValue(kindOf(linkedItem), linkedItem.id)}
          hidden={deleteOpen}
          bikes={bikes}
          gadgets={gadgets}
          onClose={() => setDialog(null)}
          onDelete={() => dialog.item && deleteCycle(dialog.item)}
          onSaved={finishMaintenance}
        />
      )}
      {dialog?.kind === 'mount' && linkedItem && (
        <MountDialog
          item={linkedItem}
          bikes={bikes}
          hasMoreBikes={data.bikes.pageInfo.hasNextPage}
          gadgets={gadgets}
          hasMoreGadgets={data.gadgets.pageInfo.hasNextPage}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null)
            reload()
          }}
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
          finalFocusEl={() => focusAfterDeleteRef.current?.current ?? null}
        />
      )}
    </>
  )
}

export function GaragePage() {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()
  const showroom = useLocation().pathname === paths.garageShowroom

  const refreshAfterChange = () => {
    retry()
    maintenanceEvents.dispatchEvent(new Event('changed'))
  }

  return (
    <Page title={showroom ? t('garage.showroom.title') : t('nav.garage')} hideTitle={!showroom}>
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

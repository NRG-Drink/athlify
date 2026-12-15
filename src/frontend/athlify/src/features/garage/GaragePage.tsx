import { Stack } from '@chakra-ui/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Page } from '../../components/Page'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFetchKey } from '../../relay/useFetchKey'
import { useRefetchOnFocus } from '../../relay/useRefetchOnFocus'
import { isDeactivated, equipmentLabel } from '../../lib/equipment'
import { maintenanceEvents } from '../../lib/maintenanceEvents'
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
import { GarageSkeleton } from './GarageSkeleton'
import {
  isGadget,
  kindOf,
  type EquipmentItem,
  type EquipmentKind,
  type MaintenanceCycle,
} from './garageTypes'
import { maintenanceEntries, type MaintenanceEntry } from './maintenance'
import { MaintenanceFormDialog } from './MaintenanceFormDialog'
import { serviceInput } from './maintenanceValues'
import { PhotoRetryAlert } from './PhotoRetryAlert'
import { deleteBikePhoto, putBikePhoto } from './bikePhotoApi'
import { useGarageMutations } from './useGarageMutations'
import type { GaragePageQuery as GaragePageQueryType } from './__generated__/GaragePageQuery.graphql'

const pageQuery = graphql`
  query GaragePageQuery($gridCount: Int!, $today: LocalDate!) {
    ...GadgetGrid_query @arguments(count: $gridCount, today: $today)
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
  const addBikeRef = useRef<HTMLButtonElement>(null)
  const addGadgetRef = useRef<HTMLButtonElement>(null)
  const addCycleRef = useRef<HTMLButtonElement>(null)
  const loadedGadgets = useRef(GADGET_PAGE_SIZE)
  const [gridCount, setGridCount] = useState(GADGET_PAGE_SIZE)
  const focusAfterDeleteRef = useRef<HTMLElement | null>(null)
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
  const loadedCount = () => Math.max(loadedGadgets.current, GADGET_PAGE_SIZE)
  useRefetchOnFocus(pageQuery, () => ({
    gridCount: loadedCount(),
    today: localDateKey(new Date()),
  }))
  const reportLoadedGadgets = useCallback((count: number) => {
    loadedGadgets.current = count
  }, [])
  const reload = () => {
    setGridCount(loadedCount())
    refresh()
  }
  const [searchParams] = useSearchParams()
  const linkedId = searchParams.get('equipment')
  const linkedSection = searchParams.get('section')

  useEffect(() => {
    if (!linkedId || linkedSection !== 'maintenance') return
    document.getElementById('garage-maintenance-heading')?.scrollIntoView({ block: 'start' })
  }, [linkedId, linkedSection])

  if (!data.bikes.nodes || !data.gadgets.nodes) {
    throw new Error('The Garage response is missing equipment.')
  }

  const bikes = data.bikes.nodes.map(withEquipmentFields)
  const gadgets = data.gadgets.nodes.map(withEquipmentFields)
  const cycles = maintenanceEntries([...bikes, ...gadgets])
  const retired = (item: EquipmentItem) => isDeactivated(item, today)
  const activeBikes = bikes.filter((item) => !retired(item))
  const activeGadgets = gadgets.filter((item) => !retired(item))
  const retiredBikes = bikes.filter(retired)
  const retiredGadgets = gadgets.filter(retired)
  const linkedItem = [...bikes, ...gadgets].find((item) => item.id === linkedId)
  const highlightedId = linkedItem?.id ?? null
  const scrollToLinked = linkedSection !== 'maintenance'
  const linkedRetiredCycles = linkedItem && retired(linkedItem) && !scrollToLinked
  const hasEquipment = bikes.length + gadgets.length > 0

  const savePhoto = async ({ uid, photoFile, removePhoto }: PendingPhoto) => {
    if (!photoFile && !removePhoto) {
      setPendingPhoto(null)
      reload()
      return
    }

    setPhotoBusy(true)
    try {
      if (photoFile) await putBikePhoto(uid, photoFile)
      else await deleteBikePhoto(uid)
      setPendingPhoto(null)
      setPhotoVersion((version) => version + 1)
      reload()
    } catch {
      setPendingPhoto({ uid, photoFile, removePhoto })
      reload()
    } finally {
      setPhotoBusy(false)
    }
  }

  const finishEquipment = (saved: SavedEquipment) => {
    setDialog(null)
    if (saved.kind === 'bike') void savePhoto(saved)
    else reload()
  }

  const finishMaintenance = () => {
    setDialog(null)
    reload()
  }

  const logService = ({ cycle }: MaintenanceEntry, date: string, onSaved: () => void) => {
    mutations.updateCycle(cycle.id, serviceInput(cycle, date), {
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
      focusAfterDeleteRef.current = addRefOf[kind].current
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
  const editEquipment = (item: EquipmentItem) =>
    setDialog(isGadget(item) ? { kind: 'gadget', item } : { kind: 'bike', item })
  const deleteEquipment = (item: EquipmentItem) =>
    askDelete({ kind: kindOf(item), id: item.id, name: equipmentLabel(item) })
  const deleteCycle = ({ id, name }: MaintenanceCycle) =>
    askDelete({ kind: 'maintenance', id, name })

  return (
    <>
      <Stack gap={{ base: '6', md: '3' }}>
        {pendingPhoto && (
          <PhotoRetryAlert
            removal={pendingPhoto.removePhoto}
            busy={photoBusy}
            onRetry={() => void retryPhoto()}
          />
        )}

        <GarageBikes
          active={activeBikes}
          retired={retiredBikes}
          gadgets={activeGadgets}
          photoVersion={photoVersion}
          linkedId={highlightedId}
          scrollToLinked={scrollToLinked}
          hasMore={data.bikes.pageInfo.hasNextPage}
          addRef={addBikeRef}
          onAdd={addBicycle}
          onOpen={editEquipment}
        />

        <GarageGadgets
          query={data}
          active={activeGadgets}
          retired={retiredGadgets}
          linkedId={highlightedId}
          scrollToLinked={scrollToLinked}
          addRef={addGadgetRef}
          onAdd={addGadget}
          onOpen={editEquipment}
          onLoaded={reportLoadedGadgets}
        />

        <GarageMaintenance
          entries={cycles}
          linkedRetiredId={linkedRetiredCycles ? highlightedId : null}
          canAdd={hasEquipment}
          shownGadgets={data.gadgets.pageInfo.hasNextPage ? gadgets.length : null}
          addRef={addCycleRef}
          busy={mutations.isSaving}
          onAdd={addCycle}
          onLogService={logService}
          onEdit={({ cycle }) => setDialog({ kind: 'maintenance', item: cycle })}
          onDelete={({ cycle }) => deleteCycle(cycle)}
        />
      </Stack>

      {dialog && dialog.kind !== 'maintenance' && (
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
          hidden={deleteOpen}
          bikes={bikes}
          gadgets={gadgets}
          onClose={() => setDialog(null)}
          onDelete={() => dialog.item && deleteCycle(dialog.item)}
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

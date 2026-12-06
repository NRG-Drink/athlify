import { useTranslation } from 'react-i18next'
import { graphql, useMutation } from 'react-relay'
import { toaster } from '../../components/ui/toaster'
import {
  relayErrorsOf,
  translateFieldErrors,
  type GraphQLErrorLike,
  type MappedFieldErrors,
} from '../../lib/fieldErrors'
import { mapEquipmentErrors, type EquipmentField } from './equipmentValues'
import type { EquipmentKind } from './garageTypes'
import {
  mapMaintenanceErrors,
  type MaintenanceCycleInput,
  type MaintenanceField,
} from './maintenanceValues'
import type { useGarageMutationsCreateCycleMutation } from './__generated__/useGarageMutationsCreateCycleMutation.graphql'
import type { useGarageMutationsCreateGadgetMutation } from './__generated__/useGarageMutationsCreateGadgetMutation.graphql'
import type { useGarageMutationsCreateVehicleMutation } from './__generated__/useGarageMutationsCreateVehicleMutation.graphql'
import type { useGarageMutationsDeleteCycleMutation } from './__generated__/useGarageMutationsDeleteCycleMutation.graphql'
import type { useGarageMutationsDeleteGadgetMutation } from './__generated__/useGarageMutationsDeleteGadgetMutation.graphql'
import type { useGarageMutationsDeleteVehicleMutation } from './__generated__/useGarageMutationsDeleteVehicleMutation.graphql'
import type { useGarageMutationsUpdateCycleMutation } from './__generated__/useGarageMutationsUpdateCycleMutation.graphql'
import type { useGarageMutationsUpdateGadgetMutation } from './__generated__/useGarageMutationsUpdateGadgetMutation.graphql'
import type { useGarageMutationsUpdateVehicleMutation } from './__generated__/useGarageMutationsUpdateVehicleMutation.graphql'

const createVehicleMutation = graphql`
  mutation useGarageMutationsCreateVehicleMutation($vehicle: VehicleInput!) {
    createVehicle(vehicle: $vehicle) {
      id
      uid
    }
  }
`
const updateVehicleMutation = graphql`
  mutation useGarageMutationsUpdateVehicleMutation($id: ID!, $vehicle: VehicleInput!) {
    updateVehicle(id: $id, vehicle: $vehicle) {
      id
      uid
    }
  }
`
const deleteVehicleMutation = graphql`
  mutation useGarageMutationsDeleteVehicleMutation($id: ID!) {
    deleteVehicle(id: $id)
  }
`
const createGadgetMutation = graphql`
  mutation useGarageMutationsCreateGadgetMutation($gadget: GadgetInput!) {
    createGadget(gadget: $gadget) {
      id
    }
  }
`
const updateGadgetMutation = graphql`
  mutation useGarageMutationsUpdateGadgetMutation($id: ID!, $gadget: GadgetInput!) {
    updateGadget(id: $id, gadget: $gadget) {
      id
    }
  }
`
const deleteGadgetMutation = graphql`
  mutation useGarageMutationsDeleteGadgetMutation($id: ID!) {
    deleteGadget(id: $id)
  }
`
const createCycleMutation = graphql`
  mutation useGarageMutationsCreateCycleMutation($maintenanceCycle: MaintenanceCycleInput!) {
    createMaintenanceCycle(maintenanceCycle: $maintenanceCycle) {
      id
    }
  }
`
const updateCycleMutation = graphql`
  mutation useGarageMutationsUpdateCycleMutation(
    $id: ID!
    $maintenanceCycle: MaintenanceCycleInput!
  ) {
    updateMaintenanceCycle(id: $id, maintenanceCycle: $maintenanceCycle) {
      id
    }
  }
`
const deleteCycleMutation = graphql`
  mutation useGarageMutationsDeleteCycleMutation($id: ID!) {
    deleteMaintenanceCycle(id: $id)
  }
`

interface SaveCallbacks<Field extends string = EquipmentField> {
  onSuccess: (result: string) => void
  /** Receives the translated message of each rejected field; without it a rejection is a toast. */
  onFieldErrors?: (errors: Partial<Record<Field, string>>) => void
}

export function useGarageMutations() {
  const { t } = useTranslation()
  const [commitCreateVehicle, creatingVehicle] =
    useMutation<useGarageMutationsCreateVehicleMutation>(createVehicleMutation)
  const [commitUpdateVehicle, updatingVehicle] =
    useMutation<useGarageMutationsUpdateVehicleMutation>(updateVehicleMutation)
  const [commitDeleteVehicle, deletingVehicle] =
    useMutation<useGarageMutationsDeleteVehicleMutation>(deleteVehicleMutation)
  const [commitCreateGadget, creatingGadget] =
    useMutation<useGarageMutationsCreateGadgetMutation>(createGadgetMutation)
  const [commitUpdateGadget, updatingGadget] =
    useMutation<useGarageMutationsUpdateGadgetMutation>(updateGadgetMutation)
  const [commitDeleteGadget, deletingGadget] =
    useMutation<useGarageMutationsDeleteGadgetMutation>(deleteGadgetMutation)
  const [commitCreateCycle, creatingCycle] =
    useMutation<useGarageMutationsCreateCycleMutation>(createCycleMutation)
  const [commitUpdateCycle, updatingCycle] =
    useMutation<useGarageMutationsUpdateCycleMutation>(updateCycleMutation)
  const [commitDeleteCycle, deletingCycle] =
    useMutation<useGarageMutationsDeleteCycleMutation>(deleteCycleMutation)

  const fail = (message: string) => {
    toaster.create({ type: 'error', title: t(message) })
  }
  const succeed = (message: string) => {
    toaster.create({ type: 'success', title: t(message) })
  }

  const rejected = <Field extends string>(
    mapped: MappedFieldErrors<Field>,
    onFieldErrors: ((errors: Partial<Record<Field, string>>) => void) | undefined,
  ) => {
    if (!onFieldErrors) return fail('garage.errors.saveFailed')
    const fieldErrors = translateFieldErrors(t, mapped)
    onFieldErrors(fieldErrors)
    if (mapped.general || Object.keys(fieldErrors).length === 0) fail('garage.errors.saveFailed')
  }

  const saveHandlers = <Response, Field extends string = EquipmentField>(
    resultOf: (response: Response) => string | undefined,
    messageKey: string,
    { onSuccess, onFieldErrors }: SaveCallbacks<Field>,
    mapErrors: (errors: readonly GraphQLErrorLike[]) => MappedFieldErrors<Field>,
  ) => {
    const reject = (errors: readonly GraphQLErrorLike[]) =>
      rejected(mapErrors(errors), onFieldErrors)
    return {
      onCompleted: (response: Response, errors: readonly GraphQLErrorLike[] | null) => {
        const result = resultOf(response)
        if (errors?.length || result === undefined) return reject(errors ?? [])
        succeed(messageKey)
        onSuccess(result)
      },
      onError: (error: Error) => reject(relayErrorsOf(error)),
    }
  }

  const createVehicle = (
    vehicle: useGarageMutationsCreateVehicleMutation['variables']['vehicle'],
    callbacks: SaveCallbacks,
  ) =>
    commitCreateVehicle({
      variables: { vehicle },
      ...saveHandlers<useGarageMutationsCreateVehicleMutation['response']>(
        (response) => response.createVehicle?.uid,
        'garage.bicycles.saved',
        callbacks,
        mapEquipmentErrors,
      ),
    })

  const updateVehicle = (
    id: string,
    vehicle: useGarageMutationsUpdateVehicleMutation['variables']['vehicle'],
    callbacks: SaveCallbacks,
  ) =>
    commitUpdateVehicle({
      variables: { id, vehicle },
      ...saveHandlers<useGarageMutationsUpdateVehicleMutation['response']>(
        (response) => response.updateVehicle?.uid,
        'garage.bicycles.saved',
        callbacks,
        mapEquipmentErrors,
      ),
    })

  const createGadget = (
    gadget: useGarageMutationsCreateGadgetMutation['variables']['gadget'],
    callbacks: SaveCallbacks,
  ) =>
    commitCreateGadget({
      variables: { gadget },
      ...saveHandlers<useGarageMutationsCreateGadgetMutation['response']>(
        (response) => response.createGadget?.id,
        'garage.gadgets.saved',
        callbacks,
        mapEquipmentErrors,
      ),
    })

  const updateGadget = (
    id: string,
    gadget: useGarageMutationsUpdateGadgetMutation['variables']['gadget'],
    callbacks: SaveCallbacks,
  ) =>
    commitUpdateGadget({
      variables: { id, gadget },
      ...saveHandlers<useGarageMutationsUpdateGadgetMutation['response']>(
        (response) => response.updateGadget?.id,
        'garage.gadgets.saved',
        callbacks,
        mapEquipmentErrors,
      ),
    })

  const settleDelete = (
    result: string | null | undefined,
    errors: readonly GraphQLErrorLike[] | null | undefined,
    messageKey: string,
    onGone: () => void,
  ) => {
    if (errors?.length) return fail('garage.errors.deleteFailed')
    if (result) succeed(messageKey)
    else fail('garage.errors.deleteFailed')
    onGone()
  }

  const deleteVehicle = (id: string, onGone: () => void) =>
    commitDeleteVehicle({
      variables: { id },
      onCompleted: (response, errors) =>
        settleDelete(response.deleteVehicle, errors, 'garage.bicycles.deleted', onGone),
      onError: () => fail('garage.errors.deleteFailed'),
    })

  const deleteGadget = (id: string, onGone: () => void) =>
    commitDeleteGadget({
      variables: { id },
      onCompleted: (response, errors) =>
        settleDelete(response.deleteGadget, errors, 'garage.gadgets.deleted', onGone),
      onError: () => fail('garage.errors.deleteFailed'),
    })

  const createCycle = (
    maintenanceCycle: MaintenanceCycleInput,
    callbacks: SaveCallbacks<MaintenanceField>,
  ) =>
    commitCreateCycle({
      variables: { maintenanceCycle },
      ...saveHandlers<useGarageMutationsCreateCycleMutation['response'], MaintenanceField>(
        (response) => response.createMaintenanceCycle?.id,
        'garage.maintenance.saved',
        callbacks,
        mapMaintenanceErrors,
      ),
    })

  const updateCycle = (
    id: string,
    maintenanceCycle: MaintenanceCycleInput,
    callbacks: SaveCallbacks<MaintenanceField>,
  ) =>
    commitUpdateCycle({
      variables: { id, maintenanceCycle },
      ...saveHandlers<useGarageMutationsUpdateCycleMutation['response'], MaintenanceField>(
        (response) => response.updateMaintenanceCycle?.id,
        'garage.maintenance.saved',
        callbacks,
        mapMaintenanceErrors,
      ),
    })

  const deleteCycle = (id: string, onSaved: () => void) =>
    commitDeleteCycle({
      variables: { id },
      onCompleted: (response, errors) => {
        if (errors?.length || !response.deleteMaintenanceCycle)
          return fail('garage.errors.deleteFailed')
        succeed('garage.maintenance.deleted')
        onSaved()
      },
      onError: () => fail('garage.errors.deleteFailed'),
    })

  const saveEquipment = (
    {
      kind,
      id,
      input,
      vehicleIds,
    }: {
      kind: EquipmentKind
      /** The id of the equipment to update; without it the equipment is created. */
      id: string | null
      input: useGarageMutationsCreateVehicleMutation['variables']['vehicle']
      /** The bicycles a gadget is mounted on; bicycles have none. */
      vehicleIds: string[]
    },
    callbacks: SaveCallbacks,
  ) => {
    if (kind === 'vehicle')
      return id ? updateVehicle(id, input, callbacks) : createVehicle(input, callbacks)
    const gadget = { ...input, vehicleIds }
    return id ? updateGadget(id, gadget, callbacks) : createGadget(gadget, callbacks)
  }

  const deleteEquipment = (kind: EquipmentKind, id: string, onGone: () => void) =>
    kind === 'vehicle' ? deleteVehicle(id, onGone) : deleteGadget(id, onGone)

  return {
    saveEquipment,
    deleteEquipment,
    createCycle,
    updateCycle,
    deleteCycle,
    isSaving:
      creatingVehicle ||
      updatingVehicle ||
      creatingGadget ||
      updatingGadget ||
      creatingCycle ||
      updatingCycle,
    isDeleting: deletingVehicle || deletingGadget || deletingCycle,
  }
}

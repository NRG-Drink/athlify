import { useTranslation } from 'react-i18next'
import { graphql, useMutation } from 'react-relay'
import { toaster } from '../../components/ui/toaster'
import { relayErrorsOf, translateFieldErrors, type GraphQLErrorLike } from '../../lib/fieldErrors'
import { mapEquipmentErrors, type EquipmentErrors } from './equipmentValues'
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

interface SaveCallbacks {
  onSuccess: (result: string) => void
  /** Called with the translated message of each field the server rejected. */
  onFieldErrors: (errors: EquipmentErrors) => void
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

  const rejected = (
    errors: readonly GraphQLErrorLike[],
    onFieldErrors: (errors: EquipmentErrors) => void,
  ) => {
    const mapped = mapEquipmentErrors(errors)
    const fieldErrors = translateFieldErrors(t, mapped)
    onFieldErrors(fieldErrors)
    if (mapped.general || Object.keys(fieldErrors).length === 0) fail('garage.errors.saveFailed')
  }

  const saveHandlers = <Response>(
    resultOf: (response: Response) => string | undefined,
    messageKey: string,
    { onSuccess, onFieldErrors }: SaveCallbacks,
  ) => ({
    onCompleted: (response: Response, errors: readonly GraphQLErrorLike[] | null) => {
      const result = resultOf(response)
      if (errors?.length || result === undefined) return rejected(errors ?? [], onFieldErrors)
      succeed(messageKey)
      onSuccess(result)
    },
    onError: (error: Error) => rejected(relayErrorsOf(error), onFieldErrors),
  })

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
    maintenanceCycle: useGarageMutationsCreateCycleMutation['variables']['maintenanceCycle'],
    onSaved: () => void,
  ) =>
    commitCreateCycle({
      variables: { maintenanceCycle },
      onCompleted: (response, errors) => {
        if (errors?.length || !response.createMaintenanceCycle)
          return fail('garage.errors.saveFailed')
        succeed('garage.maintenance.saved')
        onSaved()
      },
      onError: () => fail('garage.errors.saveFailed'),
    })

  const updateCycle = (
    id: string,
    maintenanceCycle: useGarageMutationsUpdateCycleMutation['variables']['maintenanceCycle'],
    onSaved: () => void,
  ) =>
    commitUpdateCycle({
      variables: { id, maintenanceCycle },
      onCompleted: (response, errors) => {
        if (errors?.length || !response.updateMaintenanceCycle)
          return fail('garage.errors.saveFailed')
        succeed('garage.maintenance.saved')
        onSaved()
      },
      onError: () => fail('garage.errors.saveFailed'),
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

  return {
    createVehicle,
    updateVehicle,
    deleteVehicle,
    createGadget,
    updateGadget,
    deleteGadget,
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

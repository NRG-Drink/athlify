import { useTranslation } from 'react-i18next'
import { graphql, useMutation } from 'react-relay'
import { toaster } from '../../components/ui/toaster'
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

  const createVehicle = (
    vehicle: useGarageMutationsCreateVehicleMutation['variables']['vehicle'],
    onSaved: (uid: string) => void,
  ) =>
    commitCreateVehicle({
      variables: { vehicle },
      onCompleted: (response, errors) => {
        const saved = response.createVehicle
        if (errors?.length || !saved) return fail('garage.errors.saveFailed')
        succeed('garage.bicycles.saved')
        onSaved(saved.uid)
      },
      onError: () => fail('garage.errors.saveFailed'),
    })

  const updateVehicle = (
    id: string,
    vehicle: useGarageMutationsUpdateVehicleMutation['variables']['vehicle'],
    onSaved: (uid: string) => void,
  ) =>
    commitUpdateVehicle({
      variables: { id, vehicle },
      onCompleted: (response, errors) => {
        const saved = response.updateVehicle
        if (errors?.length || !saved) return fail('garage.errors.saveFailed')
        succeed('garage.bicycles.saved')
        onSaved(saved.uid)
      },
      onError: () => fail('garage.errors.saveFailed'),
    })

  const deleteVehicle = (id: string, onSaved: () => void) =>
    commitDeleteVehicle({
      variables: { id },
      onCompleted: (response, errors) => {
        if (errors?.length || !response.deleteVehicle) return fail('garage.errors.deleteFailed')
        succeed('garage.bicycles.deleted')
        onSaved()
      },
      onError: () => fail('garage.errors.deleteFailed'),
    })

  const createGadget = (gadget: useGarageMutationsCreateGadgetMutation['variables']['gadget'], onSaved: () => void) =>
    commitCreateGadget({
      variables: { gadget },
      onCompleted: (response, errors) => {
        if (errors?.length || !response.createGadget) return fail('garage.errors.saveFailed')
        succeed('garage.gadgets.saved')
        onSaved()
      },
      onError: () => fail('garage.errors.saveFailed'),
    })

  const updateGadget = (
    id: string,
    gadget: useGarageMutationsUpdateGadgetMutation['variables']['gadget'],
    onSaved: () => void,
  ) =>
    commitUpdateGadget({
      variables: { id, gadget },
      onCompleted: (response, errors) => {
        if (errors?.length || !response.updateGadget) return fail('garage.errors.saveFailed')
        succeed('garage.gadgets.saved')
        onSaved()
      },
      onError: () => fail('garage.errors.saveFailed'),
    })

  const deleteGadget = (id: string, onSaved: () => void) =>
    commitDeleteGadget({
      variables: { id },
      onCompleted: (response, errors) => {
        if (errors?.length || !response.deleteGadget) return fail('garage.errors.deleteFailed')
        succeed('garage.gadgets.deleted')
        onSaved()
      },
      onError: () => fail('garage.errors.deleteFailed'),
    })

  const createCycle = (
    maintenanceCycle: useGarageMutationsCreateCycleMutation['variables']['maintenanceCycle'],
    onSaved: () => void,
  ) =>
    commitCreateCycle({
      variables: { maintenanceCycle },
      onCompleted: (response, errors) => {
        if (errors?.length || !response.createMaintenanceCycle) return fail('garage.errors.saveFailed')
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
        if (errors?.length || !response.updateMaintenanceCycle) return fail('garage.errors.saveFailed')
        succeed('garage.maintenance.saved')
        onSaved()
      },
      onError: () => fail('garage.errors.saveFailed'),
    })

  const deleteCycle = (id: string, onSaved: () => void) =>
    commitDeleteCycle({
      variables: { id },
      onCompleted: (response, errors) => {
        if (errors?.length || !response.deleteMaintenanceCycle) return fail('garage.errors.deleteFailed')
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
    isSaving: creatingVehicle || updatingVehicle || creatingGadget || updatingGadget || creatingCycle || updatingCycle,
    isDeleting: deletingVehicle || deletingGadget || deletingCycle,
  }
}

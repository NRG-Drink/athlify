import { useCallback, useState } from 'react'
import { graphql, useMutation } from 'react-relay'
import type { RecordProxy, RecordSourceSelectorProxy } from 'relay-runtime'
import { relayErrorsOf, type GraphQLErrorLike } from '../../lib/fieldErrors'
import { paths } from '../../navigation/paths'
import { redirectTo } from './redirect'
import { wahooErrorKey } from './wahooErrors'
import type { useWahooCheckMutation } from './__generated__/useWahooCheckMutation.graphql'
import type { useWahooCompleteMutation } from './__generated__/useWahooCompleteMutation.graphql'
import type { useWahooDisconnectMutation } from './__generated__/useWahooDisconnectMutation.graphql'
import type { useWahooRemoveMutation } from './__generated__/useWahooRemoveMutation.graphql'
import type { useWahooSaveMutation } from './__generated__/useWahooSaveMutation.graphql'
import type { useWahooStartMutation } from './__generated__/useWahooStartMutation.graphql'

const saveMutation = graphql`
  mutation useWahooSaveMutation($clientId: String!, $clientSecret: String!) {
    saveWahooCredentials(clientId: $clientId, clientSecret: $clientSecret) {
      configured
      clientId
      connected
    }
  }
`

const removeMutation = graphql`
  mutation useWahooRemoveMutation {
    removeWahooCredentials {
      configured
      clientId
      connected
    }
  }
`

const startMutation = graphql`
  mutation useWahooStartMutation($redirectUri: String!) {
    startWahooConnection(redirectUri: $redirectUri)
  }
`

const completeMutation = graphql`
  mutation useWahooCompleteMutation($code: String!, $state: String!) {
    completeWahooConnection(code: $code, state: $state) {
      configured
      clientId
      connected
    }
  }
`

const checkMutation = graphql`
  mutation useWahooCheckMutation {
    checkWahooConnection {
      outcome
      status {
        configured
        clientId
        connected
      }
    }
  }
`

const disconnectMutation = graphql`
  mutation useWahooDisconnectMutation {
    disconnectWahoo {
      deauthorized
      status {
        configured
        clientId
        connected
      }
    }
  }
`

/** The address Wahoo sends the user back to; the user registers it in their Wahoo app. */
export const wahooRedirectUri = () => `${window.location.origin}${paths.settings}`

/** Puts the status a mutation returned where the status query reads it. */
const showStatus =
  (select: (store: RecordSourceSelectorProxy) => RecordProxy | null | undefined) =>
  (store: RecordSourceSelectorProxy) => {
    const status = select(store)
    if (status) store.getRoot().setLinkedRecord(status, 'wahooStatus')
  }

/** What a connection check found; the server removes the connection when it is `DISCONNECTED`. */
export type WahooCheckOutcome = useWahooCheckMutation['response']['checkWahooConnection']['outcome']

/** The Wahoo mutations of the Settings panel, with the i18n key of the latest failure. */
export function useWahoo() {
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const [commitSave, isSaving] = useMutation<useWahooSaveMutation>(saveMutation)
  const [commitRemove, isRemoving] = useMutation<useWahooRemoveMutation>(removeMutation)
  const [commitStart, isStarting] = useMutation<useWahooStartMutation>(startMutation)
  const [commitComplete, isCompleting] = useMutation<useWahooCompleteMutation>(completeMutation)
  const [commitCheck, isChecking] = useMutation<useWahooCheckMutation>(checkMutation)
  const [commitDisconnect, isDisconnecting] =
    useMutation<useWahooDisconnectMutation>(disconnectMutation)

  const handlers = useCallback(<T>(onSuccess?: (response: T) => void) => {
    setErrorKey(null)
    return {
      onCompleted: (response: T, errors: readonly GraphQLErrorLike[] | null | undefined) => {
        if (errors?.length) setErrorKey(wahooErrorKey(errors))
        else onSuccess?.(response)
      },
      onError: (error: Error) => setErrorKey(wahooErrorKey(relayErrorsOf(error))),
    }
  }, [])

  const save = (clientId: string, clientSecret: string, onSuccess: () => void) =>
    commitSave({
      variables: { clientId, clientSecret },
      updater: showStatus((store) => store.getRootField('saveWahooCredentials')),
      ...handlers(onSuccess),
    })

  const remove = (onSuccess: () => void) =>
    commitRemove({
      variables: {},
      updater: showStatus((store) => store.getRootField('removeWahooCredentials')),
      ...handlers(onSuccess),
    })

  const connect = () =>
    commitStart({
      variables: { redirectUri: wahooRedirectUri() },
      ...handlers<useWahooStartMutation['response']>(({ startWahooConnection }) =>
        redirectTo(startWahooConnection),
      ),
    })

  const complete = useCallback(
    (code: string, state: string) =>
      commitComplete({
        variables: { code, state },
        updater: showStatus((store) => store.getRootField('completeWahooConnection')),
        ...handlers(),
      }),
    [commitComplete, handlers],
  )

  const check = (onSuccess: (outcome: WahooCheckOutcome) => void) =>
    commitCheck({
      variables: {},
      updater: showStatus((store) =>
        store.getRootField('checkWahooConnection')?.getLinkedRecord('status'),
      ),
      ...handlers<useWahooCheckMutation['response']>(({ checkWahooConnection }) =>
        onSuccess(checkWahooConnection.outcome),
      ),
    })

  const disconnect = (onSuccess: (deauthorized: boolean) => void) =>
    commitDisconnect({
      variables: {},
      updater: showStatus((store) =>
        store.getRootField('disconnectWahoo')?.getLinkedRecord('status'),
      ),
      ...handlers<useWahooDisconnectMutation['response']>(({ disconnectWahoo }) =>
        onSuccess(disconnectWahoo.deauthorized),
      ),
    })

  return {
    errorKey,
    setErrorKey,
    save,
    remove,
    connect,
    complete,
    check,
    disconnect,
    isSaving,
    isRemoving,
    isStarting,
    isCompleting,
    isChecking,
    isDisconnecting,
  }
}

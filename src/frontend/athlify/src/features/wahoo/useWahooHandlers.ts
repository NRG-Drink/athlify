import { useCallback, useState } from 'react'
import { relayErrorsOf, type GraphQLErrorLike } from '../../lib/fieldErrors'
import { wahooErrorKey } from './wahooErrors'

/** Mutation callbacks that keep the i18n key of the latest Wahoo failure. */
export function useWahooHandlers() {
  const [errorKey, setErrorKey] = useState<string | null>(null)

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

  return { errorKey, setErrorKey, handlers }
}

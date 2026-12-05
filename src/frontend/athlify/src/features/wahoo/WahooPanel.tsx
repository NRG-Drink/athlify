import { Alert, Button, Flex, Skeleton, Spinner, Stack, Text } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck } from 'react-icons/lu'
import { graphql, useLazyLoadQuery } from 'react-relay'
import { useSearchParams } from 'react-router-dom'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { QueryBoundary } from '../../components/QueryBoundary'
import { useFetchKey } from '../../relay/useFetchKey'
import { SettingsPanel } from '../settings/SettingsPanel'
import { useWahoo, type WahooCheckOutcome } from './useWahoo'
import { WahooAttribution } from './WahooAttribution'
import { WahooSyncDialog } from './WahooSyncDialog'
import { WahooSyncStatus } from './WahooSyncStatus'
import { WahooCredentialsForm } from './WahooCredentialsForm'
import type { WahooPanelQuery } from './__generated__/WahooPanelQuery.graphql'

const query = graphql`
  query WahooPanelQuery {
    wahooStatus {
      configured
      clientId
      connected
      lastSyncAt
      lastSyncError
    }
  }
`

/** What Wahoo appends to the Settings address when it sends the user back. */
const CALLBACK_PARAMS = ['code', 'state', 'error', 'error_description']

const CHECK_STATUS: Readonly<Record<WahooCheckOutcome, 'success' | 'warning' | 'error'>> = {
  OK: 'success',
  DISCONNECTED: 'error',
  MISSING_PERMISSION: 'warning',
  RATE_LIMITED: 'warning',
  UNAVAILABLE: 'warning',
  '%future added value': 'warning',
}

function WahooContent({ fetchKey, onSynced }: { fetchKey: number; onSynced: () => void }) {
  const { t } = useTranslation()
  const { wahooStatus } = useLazyLoadQuery<WahooPanelQuery>(
    query,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  )
  const wahoo = useWahoo()
  const [searchParams, setSearchParams] = useSearchParams()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState<'disconnect' | 'remove' | null>(null)
  const [grantMayRemain, setGrantMayRemain] = useState(false)
  const [checkOutcome, setCheckOutcome] = useState<WahooCheckOutcome | null>(null)
  const [syncing, setSyncing] = useState(false)
  const handledCallback = useRef(false)
  const { complete, setErrorKey } = wahoo

  useEffect(() => {
    const code = searchParams.get('code')
    const denied = searchParams.has('error')
    if (handledCallback.current || (!code && !denied)) return
    handledCallback.current = true
    if (denied) setErrorKey('wahoo.errors.denied')
    else if (code) complete(code, searchParams.get('state') ?? '')
    setSearchParams(
      (current) => {
        CALLBACK_PARAMS.forEach((name) => current.delete(name))
        return current
      },
      { replace: true },
    )
  }, [searchParams, setSearchParams, complete, setErrorKey])

  if (!wahooStatus.configured) {
    return (
      <Alert.Root status="info">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>{t('wahoo.keyMissing.title')}</Alert.Title>
          <Alert.Description>{t('wahoo.keyMissing.description')}</Alert.Description>
        </Alert.Content>
      </Alert.Root>
    )
  }

  const { clientId, connected } = wahooStatus
  const showForm = clientId == null || editing

  const disconnect = () =>
    wahoo.disconnect((deauthorized) => {
      setConfirming(null)
      setCheckOutcome(null)
      setGrantMayRemain(!deauthorized)
    })

  const check = () => {
    setCheckOutcome(null)
    wahoo.check(setCheckOutcome)
  }

  const remove = () => wahoo.remove(() => setConfirming(null))

  return (
    <Stack gap="4">
      {wahoo.errorKey && (
        <Alert.Root status="error" role="alert">
          <Alert.Indicator />
          <Alert.Description>{t(wahoo.errorKey)}</Alert.Description>
        </Alert.Root>
      )}
      {grantMayRemain && !connected && (
        <Alert.Root status="warning" role="alert">
          <Alert.Indicator />
          <Alert.Description>{t('wahoo.disconnect.notDeauthorized')}</Alert.Description>
        </Alert.Root>
      )}

      {checkOutcome && (
        <Alert.Root
          status={CHECK_STATUS[checkOutcome]}
          role={checkOutcome === 'OK' ? 'status' : 'alert'}
        >
          <Alert.Indicator />
          <Alert.Description>{t(`wahoo.check.${checkOutcome}`)}</Alert.Description>
        </Alert.Root>
      )}

      {wahoo.isCompleting ? (
        <Flex role="status" align="center" gap="2">
          <Spinner size="sm" color="colorPalette.solid" />
          <Text>{t('wahoo.connecting')}</Text>
        </Flex>
      ) : connected ? (
        <>
          <Flex align="center" gap="1" fontWeight="semibold">
            <LuCheck aria-hidden />
            <Text>{t('wahoo.connected')}</Text>
          </Flex>
          <Text textStyle="sm" color="fg.muted">
            {t('wahoo.storedClientId', { clientId })}
          </Text>
          <WahooSyncStatus
            lastSyncAt={wahooStatus.lastSyncAt}
            lastSyncError={wahooStatus.lastSyncError}
          />
          <Flex gap="2" wrap="wrap">
            <Button variant="outline" loading={wahoo.isChecking} onClick={check}>
              {t('wahoo.check.action')}
            </Button>
            <Button colorPalette="brand" onClick={() => setSyncing(true)}>
              {t('wahoo.sync.now')}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming('disconnect')}>
              {t('wahoo.disconnect.action')}
            </Button>
          </Flex>
        </>
      ) : (
        <>
          <Text textStyle="sm" color="fg.muted">
            {t('wahoo.intro')}
          </Text>
          {showForm ? (
            <WahooCredentialsForm
              clientId={clientId ?? null}
              busy={wahoo.isSaving}
              onSave={(id, secret) =>
                wahoo.save(id, secret, () => {
                  setEditing(false)
                  setGrantMayRemain(false)
                })
              }
              onCancel={clientId ? () => setEditing(false) : undefined}
            />
          ) : (
            <>
              <Text textStyle="sm">{t('wahoo.storedClientId', { clientId })}</Text>
              <Button
                colorPalette="brand"
                loading={wahoo.isStarting}
                width={{ base: 'full', md: 'auto' }}
                alignSelf="start"
                onClick={wahoo.connect}
              >
                {t('wahoo.connect')}
              </Button>
              <Flex gap="2" wrap="wrap">
                <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
                  {t('wahoo.edit')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming('remove')}>
                  {t('wahoo.remove.action')}
                </Button>
              </Flex>
            </>
          )}
        </>
      )}

      <WahooAttribution />

      {syncing && (
        <WahooSyncDialog
          onClose={() => {
            setSyncing(false)
            onSynced()
          }}
        />
      )}

      <ConfirmDialog
        open={confirming === 'disconnect'}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={t('wahoo.disconnect.title')}
        description={t('wahoo.disconnect.description')}
        confirmLabel={t('wahoo.disconnect.confirm')}
        busy={wahoo.isDisconnecting}
        onConfirm={disconnect}
      />
      <ConfirmDialog
        open={confirming === 'remove'}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={t('wahoo.remove.title')}
        description={t('wahoo.remove.description')}
        confirmLabel={t('wahoo.remove.confirm')}
        busy={wahoo.isRemoving}
        onConfirm={remove}
      />
    </Stack>
  )
}

/** The Wahoo panel of the Settings page; Wahoo sends the user back here after consent. */
export function WahooPanel() {
  const { t } = useTranslation()
  const [fetchKey, retry] = useFetchKey()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [searchParams] = useSearchParams()
  const returning = useRef(searchParams.has('code') || searchParams.has('error'))

  useEffect(() => {
    if (returning.current) headingRef.current?.focus()
  }, [])

  return (
    <SettingsPanel title={t('wahoo.title')} headingRef={headingRef}>
      <QueryBoundary onRetry={retry} fallback={<Skeleton h="32" borderRadius="l3" />}>
        <WahooContent fetchKey={fetchKey} onSynced={retry} />
      </QueryBoundary>
    </SettingsPanel>
  )
}

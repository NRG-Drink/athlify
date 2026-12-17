import { Flex, Spinner, Stack, Text } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { FormDialog } from '../../components/FormDialog'
import { PageErrorState } from '../../components/Page'
import { useActivityTypeOptions } from '../activities/useActivityTypeOptions'
import { useWahooSync } from './useWahooSync'
import { WahooAttribution } from './WahooAttribution'
import { WahooDuplicateField, type WahooChoice } from './WahooDuplicateField'
import { WahooRideTotal, WahooSyncSummary } from './WahooSyncSummary'

interface WahooSyncDialogProps {
  /** Called when the dialog is done; `imported` is true when activities may have changed. */
  onClose: (imported: boolean) => void
}

/** Preview, decisions and result of one synchronization; it asks Wahoo as soon as it is shown. */
export function WahooSyncDialog({ onClose }: WahooSyncDialogProps) {
  const { t } = useTranslation()
  const { preview, result, errorKey, load, confirm, isImporting } = useWahooSync()
  const [choices, setChoices] = useState<Record<string, WahooChoice>>({})
  const [discarding, setDiscarding] = useState(false)
  const requested = useRef(false)
  const types = useActivityTypeOptions()

  useEffect(() => {
    if (requested.current) return
    requested.current = true
    load()
  }, [load])

  const initial = (duplicate: NonNullable<typeof preview>['duplicates'][number]): WahooChoice => ({
    action: duplicate.preselected ? 'LINK' : 'LATER',
    typeId: duplicate.ride.type?.id ?? '',
  })
  const duplicates = preview?.duplicates ?? []
  const chosen = duplicates.map((duplicate) => ({
    duplicate,
    choice: choices[duplicate.ride.wahooWorkoutId] ?? initial(duplicate),
  }))
  const decided = chosen.filter(({ choice }) => choice.action !== 'LATER')
  const importCount =
    (preview?.newRideCount ?? 0) + chosen.filter(({ choice }) => choice.action === 'IMPORT').length
  const nothingToDo = preview !== null && preview.newRideCount === 0 && duplicates.length === 0
  const finished = result !== null || nothingToDo
  const changed = chosen.some(
    ({ duplicate, choice }) => choice.action !== initial(duplicate).action,
  )

  const close = () => {
    if (result === null && changed) setDiscarding(true)
    else onClose(result !== null)
  }

  const submit = () => {
    if (finished) close()
    else
      confirm(
        decided.map(({ duplicate, choice }) => ({
          wahooWorkoutId: duplicate.ride.wahooWorkoutId,
          action: choice.action as 'LINK' | 'IMPORT' | 'SKIP',
          activityId: choice.action === 'LINK' ? duplicate.match.activityId : null,
          typeId: choice.action === 'IMPORT' ? choice.typeId || null : null,
        })),
      )
  }

  const submitLabel = finished
    ? t('wahoo.sync.done')
    : importCount === 0
      ? t('wahoo.sync.apply')
      : t('wahoo.sync.import', { count: importCount })

  return (
    <>
      <FormDialog
        open
        onOpenChange={(open) => !open && close()}
        title={t('wahoo.sync.title')}
        submitLabel={submitLabel}
        submitDisabled={!finished && (preview === null || importCount + decided.length === 0)}
        busy={isImporting}
        onSubmit={submit}
        size="lg"
        cancelable={!finished}
        dismissOnOutsideClick={false}
      >
        <Stack gap="4">
          {errorKey && (
            <PageErrorState message={t(errorKey)} onRetry={preview ? undefined : load} />
          )}
          {result ? (
            <WahooSyncSummary result={result} />
          ) : preview === null ? (
            !errorKey && (
              <Flex role="status" align="center" gap="2">
                <Spinner size="sm" color="colorPalette.solid" />
                <Text>{t('wahoo.sync.loading')}</Text>
              </Flex>
            )
          ) : nothingToDo ? (
            preview.skippedCount > 0 ? (
              <Text>{t('wahoo.sync.skipped', { count: preview.skippedCount })}</Text>
            ) : (
              <Text>{t('wahoo.sync.upToDate')}</Text>
            )
          ) : (
            <>
              {preview.newRideCount > 0 && (
                <>
                  <WahooRideTotal count={preview.newRideCount} distance={preview.newRideDistance} />
                  <Text textStyle="sm" color="fg.muted">
                    {t('wahoo.sync.noBicycle')}
                  </Text>
                </>
              )}
              {duplicates.length > 0 && (
                <Stack gap="4">
                  <Text fontWeight="semibold">
                    {t('wahoo.sync.duplicates', { count: duplicates.length })}
                  </Text>
                  <Text textStyle="sm" color="fg.muted">
                    {t('wahoo.sync.linkNote')}
                  </Text>
                  {chosen.map(({ duplicate, choice }) => (
                    <WahooDuplicateField
                      key={duplicate.ride.wahooWorkoutId}
                      duplicate={duplicate}
                      choice={choice}
                      types={types}
                      onChange={(next) =>
                        setChoices((current) => ({
                          ...current,
                          [duplicate.ride.wahooWorkoutId]: next,
                        }))
                      }
                    />
                  ))}
                </Stack>
              )}
              {preview.skippedCount > 0 && (
                <Text textStyle="sm">
                  {t('wahoo.sync.skipped', { count: preview.skippedCount })}
                </Text>
              )}
            </>
          )}
          <WahooAttribution />
        </Stack>
      </FormDialog>
      <ConfirmDialog
        open={discarding}
        onOpenChange={setDiscarding}
        title={t('wahoo.sync.discard.title')}
        description={t('wahoo.sync.discard.description')}
        confirmLabel={t('wahoo.sync.discard.confirm')}
        busy={false}
        onConfirm={() => onClose(false)}
      />
    </>
  )
}

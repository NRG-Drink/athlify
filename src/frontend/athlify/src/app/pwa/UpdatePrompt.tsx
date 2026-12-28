import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { toaster } from '../../components/ui/toaster'

const updateToastId = 'pwa-update'

/** An installed app can stay open for days without the navigation that makes the browser look for a new version. */
const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000

export function UpdatePrompt() {
  const { t } = useTranslation()
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_scriptUrl, registered) => setRegistration(registered),
  })

  useEffect(() => {
    if (!registration) return
    const timer = setInterval(() => {
      registration.update().catch(() => undefined)
    }, UPDATE_CHECK_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [registration])

  useEffect(() => {
    if (!needRefresh) return
    toaster.create({
      id: updateToastId,
      type: 'info',
      title: t('pwa.updateAvailable'),
      duration: Number.POSITIVE_INFINITY,
      closable: true,
      action: { label: t('pwa.reload'), onClick: () => void updateServiceWorker(true) },
    })
  }, [needRefresh, t, updateServiceWorker])

  return null
}

import { Button, HStack, Text } from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fetchQuery, graphql, useRelayEnvironment } from 'react-relay'
import { PhotoInput, type PhotoCropper } from '../../components/photo/PhotoInput'
import { loadPhoto, removePhoto, uploadPhoto } from '../../components/photo/photoRequests'
import { UserAvatar } from '../../components/photo/UserAvatar'
import { toaster } from '../../components/ui/toaster'
import { announceProfileChange } from '../../lib/profileEvents'
import { SettingsPanel } from './SettingsPanel'
import type { AvatarPanelQuery } from './__generated__/AvatarPanelQuery.graphql'

const AVATAR_URL = '/api/users/me/avatar'

const avatarQuery = graphql`
  query AvatarPanelQuery {
    me {
      id
      avatarId
    }
  }
`

interface AvatarPanelProps {
  avatarId: string | null | undefined
  name: string
}

export function AvatarPanel({ avatarId, name }: AvatarPanelProps) {
  const { t } = useTranslation()
  const environment = useRelayEnvironment()
  const inputRef = useRef<HTMLInputElement>(null)
  const cropperRef = useRef<PhotoCropper>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const save = async (change: () => Promise<void>, success: string) => {
    setBusy(true)
    setError(null)
    try {
      await change()
      await fetchQuery<AvatarPanelQuery>(
        environment,
        avatarQuery,
        {},
        { fetchPolicy: 'network-only' },
      ).toPromise()
      announceProfileChange()
      toaster.create({ type: 'success', title: t(success) })
    } catch {
      setError(t('settings.avatar.failed'))
    } finally {
      setBusy(false)
    }
  }

  const cropAgain = async (photoId: string) => {
    setBusy(true)
    setError(null)
    try {
      cropperRef.current?.crop(await loadPhoto(photoId), { skipUnchanged: true })
    } catch {
      setError(t('photo.loadFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingsPanel title={t('settings.avatar.title')}>
      <Text color="fg.muted">{t('settings.avatar.intro')}</Text>
      <HStack gap="4" wrap="wrap">
        <UserAvatar
          size="2xl"
          avatarId={avatarId}
          name={name}
          alt={t('settings.avatar.alt', { name })}
        />
        <Button variant="outline" loading={busy} onClick={() => inputRef.current?.click()}>
          {t(avatarId ? 'settings.avatar.change' : 'settings.avatar.choose')}
        </Button>
        {avatarId && (
          <Button variant="outline" disabled={busy} onClick={() => void cropAgain(avatarId)}>
            {t('settings.avatar.crop')}
          </Button>
        )}
        {avatarId && (
          <Button
            variant="outline"
            colorPalette="red"
            disabled={busy}
            onClick={() => void save(() => removePhoto(AVATAR_URL), 'settings.avatar.removed')}
          >
            {t('settings.avatar.remove')}
          </Button>
        )}
      </HStack>
      <PhotoInput
        inputRef={inputRef}
        cropperRef={cropperRef}
        aspectRatio={1}
        round
        onProblem={(problem) => setError(problem ? t(problem) : null)}
        onPhoto={(photo) =>
          void save(() => uploadPhoto(AVATAR_URL, photo), 'settings.avatar.saved')
        }
      />
      {error && (
        <Text textStyle="sm" color="fg.error" role="alert">
          {error}
        </Text>
      )}
    </SettingsPanel>
  )
}

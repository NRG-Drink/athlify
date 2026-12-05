import { Button, Code, Field, Flex, Input, Link, Stack, Text } from '@chakra-ui/react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

const MAX_LENGTH = 200
const WAHOO_DEVELOPER_PORTAL = 'https://developers.wahooligan.com/cloud'
const REDIRECT_URL_PATTERN = 'https://<your-host>/settings'

interface WahooCredentialsFormProps {
  /** The stored client ID; the secret is never sent back, so it is always typed anew. */
  clientId: string | null
  busy: boolean
  onSave: (clientId: string, clientSecret: string) => void
  /** Offered when there are stored credentials to return to. */
  onCancel?: () => void
}

export function WahooCredentialsForm({
  clientId: storedClientId,
  busy,
  onSave,
  onCancel,
}: WahooCredentialsFormProps) {
  const { t } = useTranslation()
  const [clientId, setClientId] = useState(storedClientId ?? '')
  const [clientSecret, setClientSecret] = useState('')
  const complete = clientId.trim() !== '' && clientSecret.trim() !== ''

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (complete) onSave(clientId, clientSecret)
  }

  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="4" maxW="md">
        <Text textStyle="sm">{t('wahoo.setupHelp')}</Text>
        <Link
          href={WAHOO_DEVELOPER_PORTAL}
          target="_blank"
          rel="noreferrer"
          textStyle="sm"
          w="fit-content"
        >
          {t('wahoo.registerLink')}
        </Link>
        <Stack gap="1">
          <Text textStyle="sm">{t('wahoo.redirectHelp')}</Text>
          <Code w="fit-content">{REDIRECT_URL_PATTERN}</Code>
        </Stack>
        <Field.Root required>
          <Field.Label>{t('wahoo.clientId')}</Field.Label>
          <Input
            autoComplete="off"
            maxLength={MAX_LENGTH}
            value={clientId}
            onChange={(event) => setClientId(event.target.value)}
          />
        </Field.Root>
        <Field.Root required>
          <Field.Label>{t('wahoo.clientSecret')}</Field.Label>
          <Input
            type="password"
            autoComplete="new-password"
            maxLength={MAX_LENGTH}
            value={clientSecret}
            onChange={(event) => setClientSecret(event.target.value)}
          />
          <Field.HelperText>{t('wahoo.secretNote')}</Field.HelperText>
        </Field.Root>
        <Flex gap="2" wrap="wrap">
          <Button
            type="submit"
            colorPalette="brand"
            loading={busy}
            disabled={!complete}
            width={{ base: 'full', md: 'auto' }}
          >
            {t('wahoo.save')}
          </Button>
          {onCancel && (
            <Button variant="ghost" onClick={onCancel} disabled={busy}>
              {t('form.cancel')}
            </Button>
          )}
        </Flex>
      </Stack>
    </form>
  )
}

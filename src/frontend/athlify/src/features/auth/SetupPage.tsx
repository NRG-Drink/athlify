import { Alert, Button, Field, Grid, Heading, Input, Text } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { submitSetup } from '../../auth/setupApi'
import { useSetupStatus } from '../../auth/setupStatusContext'
import { AuthLayout } from '../../components/AuthLayout'
import { useSettingsForm } from '../settings/useSettingsForm'
import {
  emptySetupValues,
  SETUP_ALREADY_COMPLETE,
  SETUP_TOKEN_INVALID,
  toSetupRequest,
  USERNAME_TAKEN,
  validateSetup,
  validationErrorTexts,
  type SetupErrors,
  type SetupValues,
} from './setupValues'
import { tooManyAttemptsText } from './tooManyAttemptsText'

interface SetupFieldProps {
  field: keyof SetupValues
  label: string
  values: SetupValues
  errors: SetupErrors
  onChange: (field: keyof SetupValues, value: string) => void
  type?: 'text' | 'password'
  autoComplete: string
  help?: string
  inputRef?: React.Ref<HTMLInputElement>
}

function SetupField({
  field,
  label,
  values,
  errors,
  onChange,
  type = 'text',
  autoComplete,
  help,
  inputRef,
}: SetupFieldProps) {
  return (
    <Field.Root required invalid={!!errors[field]}>
      <Field.Label>{label}</Field.Label>
      <Input
        ref={inputRef}
        name={field}
        type={type}
        autoComplete={autoComplete}
        value={values[field]}
        onChange={(event) => onChange(field, event.target.value)}
      />
      {help && !errors[field] && <Field.HelperText>{help}</Field.HelperText>}
      <Field.ErrorText>{errors[field]}</Field.ErrorText>
    </Field.Root>
  )
}

export function SetupPage() {
  const { t, i18n } = useTranslation()
  const { markInitialized } = useSetupStatus(false)
  const tokenRef = useRef<HTMLInputElement>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { formRef, values, setValues, errors, setErrors, handleSubmit } = useSettingsForm(
    emptySetupValues,
    (draft) => validateSetup(draft, t),
  )

  useEffect(() => {
    document.title = `${t('auth.setup.title')} · Athlify`
    tokenRef.current?.focus()
  }, [t])

  const change = (field: keyof SetupValues, value: string) =>
    setValues((current) => ({ ...current, [field]: value }))

  const submit = handleSubmit(async (draft) => {
    setFailure(null)
    setIsSubmitting(true)
    try {
      const language = i18n.language.startsWith('en') ? 'en' : 'de'
      const outcome = await submitSetup(toSetupRequest(draft, language))
      if (outcome.kind === 'created') {
        markInitialized({ notice: 'setupComplete', username: draft.username.trim() })
        return
      }
      if (outcome.kind === 'throttled') {
        setFailure(tooManyAttemptsText(t, outcome.retryAfterSeconds))
        return
      }

      const codes = outcome.errors.map((error) => error.code)
      if (codes.includes(SETUP_ALREADY_COMPLETE)) {
        markInitialized({ notice: 'alreadyComplete', username: '' })
      } else if (codes.includes(SETUP_TOKEN_INVALID)) {
        setErrors({ token: t('auth.setup.token.invalid') })
      } else if (codes.includes(USERNAME_TAKEN)) {
        setErrors({ username: t('adminUsers.errors.usernameTaken') })
      } else {
        const texts = validationErrorTexts(outcome.errors, t)
        if (Object.keys(texts).length > 0) {
          setErrors(texts)
        } else {
          throw new Error('The setup was rejected for an unknown reason.')
        }
      }
    } catch {
      setFailure(t('auth.setup.failed'))
      setValues((current) => ({ ...current, password: '', confirmation: '' }))
    } finally {
      setIsSubmitting(false)
    }
  })

  return (
    <AuthLayout>
      <Grid gap="2">
        <Heading as="h1" fontSize="2rem" lineHeight="1.1">
          {t('auth.setup.title')}
        </Heading>
        <Text color="fg.muted">{t('auth.setup.description')}</Text>
      </Grid>

      {failure && (
        <Alert.Root status="error" role="alert">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{failure}</Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}

      <form ref={formRef} onSubmit={submit} noValidate>
        <Grid gap="4">
          <SetupField
            field="token"
            label={t('auth.setup.token.label')}
            help={t('auth.setup.token.help')}
            autoComplete="off"
            inputRef={tokenRef}
            values={values}
            errors={errors}
            onChange={change}
          />
          <SetupField
            field="firstName"
            label={t('auth.setup.firstName')}
            autoComplete="given-name"
            values={values}
            errors={errors}
            onChange={change}
          />
          <SetupField
            field="lastName"
            label={t('auth.setup.lastName')}
            autoComplete="family-name"
            values={values}
            errors={errors}
            onChange={change}
          />
          <SetupField
            field="username"
            label={t('auth.setup.username')}
            autoComplete="username"
            values={values}
            errors={errors}
            onChange={change}
          />
          <SetupField
            field="password"
            type="password"
            label={t('auth.setup.password')}
            autoComplete="new-password"
            values={values}
            errors={errors}
            onChange={change}
          />
          <SetupField
            field="confirmation"
            type="password"
            label={t('auth.setup.confirmation')}
            autoComplete="new-password"
            values={values}
            errors={errors}
            onChange={change}
          />
          <Button type="submit" width="full" loading={isSubmitting}>
            {t('auth.setup.submit')}
          </Button>
        </Grid>
      </form>
    </AuthLayout>
  )
}

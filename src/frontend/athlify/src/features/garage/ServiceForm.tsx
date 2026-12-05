import { Button, Field, Flex } from '@chakra-ui/react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { DateField } from '../../components/DateField'
import { formatDate, parseDate } from '../../lib/dates'
import { localDateKey } from '../../lib/period'

interface ServiceFormProps {
  busy: boolean
  onCancel: () => void
  /** Receives the service day as `YYYY-MM-DD`. */
  onSave: (date: string) => void
}

export function ServiceForm({ busy, onCancel, onSave }: ServiceFormProps) {
  const { t } = useTranslation()
  const [value, setValue] = useState(() => formatDate(new Date()))
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const date = parseDate(value)
    if (!date) return setError(t('garage.validation.invalidDate'))
    if (localDateKey(date) > localDateKey(new Date()))
      return setError(t('garage.validation.serviceDateInFuture'))
    onSave(localDateKey(date))
  }

  return (
    <form onSubmit={submit} noValidate>
      <Flex gap="2" wrap="wrap" align="flex-end" p="4" bg="bg.subtle" borderRadius="l2">
        <Field.Root invalid={!!error} w={{ base: 'full', sm: '64' }}>
          <Field.Label>{t('garage.maintenance.serviceDate')}</Field.Label>
          <DateField
            label={t('garage.maintenance.serviceDate')}
            value={value}
            onChange={(next) => {
              setValue(next)
              setError(null)
            }}
            invalid={!!error}
          />
          <Field.ErrorText>{error}</Field.ErrorText>
        </Field.Root>
        <Button type="submit" loading={busy}>
          {t('form.save')}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t('garage.maintenance.cancelService')}
        </Button>
      </Flex>
    </form>
  )
}

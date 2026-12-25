import { Checkbox } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { usePageFullWidth } from '../../layouts/usePageFullWidth'

export function FullWidthChoice({ page }: { page: string }) {
  const { t } = useTranslation()
  const [fullWidth, setFullWidth] = usePageFullWidth(page)

  return (
    <Checkbox.Root
      size="sm"
      minH="9"
      px="1"
      alignItems="center"
      hideBelow="xl"
      checked={fullWidth}
      onCheckedChange={({ checked }) => setFullWidth(checked === true)}
    >
      <Checkbox.HiddenInput />
      <Checkbox.Control />
      <Checkbox.Label>{t('layout.fullWidth')}</Checkbox.Label>
    </Checkbox.Root>
  )
}

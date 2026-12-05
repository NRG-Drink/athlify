import { Button, Field, Grid, Input, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Checklist, type ChecklistOption } from '../../components/Checklist'
import { MAX_TAG_LENGTH } from '../../lib/tags'

interface TagPickerProps {
  options: readonly ChecklistOption[]
  value: readonly string[]
  hasMore: boolean
  isCreating: boolean
  onChange: (tagIds: string[]) => void
  onSelect: (tagId: string) => void
  onCreate: (name: string, onCreated: (tagId: string) => void) => void
}

export function TagPicker({
  options,
  value,
  hasMore,
  isCreating,
  onChange,
  onSelect,
  onCreate,
}: TagPickerProps) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const trimmed = name.trim()

  const add = () => {
    if (!trimmed || isCreating) return
    const existing = options.find((tag) => tag.label.toUpperCase() === trimmed.toUpperCase())
    if (existing) {
      onSelect(existing.id)
      setName('')
      return
    }
    onCreate(trimmed, (tagId) => {
      onSelect(tagId)
      setName('')
    })
  }

  return (
    <Stack gap="2">
      {options.length > 0 && (
        <Stack gap="2">
          <Text textStyle="sm" fontWeight="medium">
            {t('garage.fields.tags')}
          </Text>
          <Checklist
            label={t('garage.fields.tags')}
            options={options}
            value={value}
            onChange={onChange}
            searchable={options.length > 8}
            hasMore={hasMore}
          />
        </Stack>
      )}
      <Grid gap="2" templateColumns="minmax(0, 1fr) auto" alignItems="end">
        <Field.Root>
          <Field.Label>{t('tags.new')}</Field.Label>
          <Input
            maxLength={MAX_TAG_LENGTH}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              add()
            }}
          />
        </Field.Root>
        <Button variant="outline" disabled={!trimmed} loading={isCreating} onClick={add}>
          {t('tags.create')}
        </Button>
      </Grid>
    </Stack>
  )
}

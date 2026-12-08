import { Button, Field, Grid, Input, Stack } from '@chakra-ui/react'
import { useState, type Dispatch, type SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'
import { Checklist, type ChecklistOption } from '../../components/Checklist'
import { MAX_NAME_LENGTH } from '../../lib/tags'

interface TagPickerProps {
  options: readonly ChecklistOption[]
  value: readonly string[]
  hasMore: boolean
  isCreating: boolean
  onChange: Dispatch<SetStateAction<string[]>>
  onCreate: (name: string, onCreated: (tagId: string) => void) => void
}

export function TagPicker({
  options,
  value,
  hasMore,
  isCreating,
  onChange,
  onCreate,
}: TagPickerProps) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const trimmed = name.trim()

  const select = (tagId: string) => {
    onChange((current) => [...new Set([...current, tagId])])
    setName('')
  }

  const add = () => {
    if (!trimmed || isCreating) return
    const existing = options.find((tag) => tag.label.toUpperCase() === trimmed.toUpperCase())
    if (existing) select(existing.id)
    else onCreate(trimmed, select)
  }

  return (
    <Stack gap="2">
      {options.length > 0 && (
        <Checklist
          label={t('garage.fields.tags')}
          showLabel
          options={options}
          value={value}
          onChange={onChange}
          searchable={options.length > 8}
          hasMore={hasMore}
        />
      )}
      <Grid gap="2" templateColumns="minmax(0, 1fr) auto" alignItems="end">
        <Field.Root>
          <Field.Label>{t('tags.new')}</Field.Label>
          <Input
            maxLength={MAX_NAME_LENGTH}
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

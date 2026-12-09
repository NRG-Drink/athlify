import { Box, Button, Flex, IconButton, Input, Stack, Text } from '@chakra-ui/react'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuPencil, LuPlus, LuTrash2, LuX } from 'react-icons/lu'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import type { TagColor } from '../../../lib/tagColors'
import { MAX_NAME_LENGTH } from '../../../lib/tags'

export interface ManagedEntry {
  id: string
  name: string
  /** Where the entry is used, as a sentence part; empty when it is unused. */
  usage: string
  /** Tags and Event types have it; empty for the automatic colour of a tag. */
  color?: TagColor | null
}

interface EntryListProps {
  entries: readonly ManagedEntry[]
  busy: boolean
  newLabel: string
  /** Replaces the plain name of an entry. */
  renderName?: (entry: ManagedEntry) => ReactNode
  /** Controls shown before rename and delete. */
  renderActions?: (entry: ManagedEntry) => ReactNode
  deleteTitle: (name: string) => string
  deleteDescription: (entry: ManagedEntry) => string
  onCreate: (name: string, onSuccess: () => void) => void
  onRename: (entry: ManagedEntry, name: string, onSuccess: () => void) => void
  onDelete: (id: string, onSuccess?: () => void) => void
}

/** The user's tags or types with create, rename and delete. */
export function EntryList({
  entries,
  busy,
  newLabel,
  renderName,
  renderActions,
  deleteTitle,
  deleteDescription,
  onCreate,
  onRename,
  onDelete,
}: EntryListProps) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const [deleting, setDeleting] = useState<ManagedEntry | null>(null)
  const newInput = useRef<HTMLInputElement>(null)

  const create = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim() || busy) return
    onCreate(name.trim(), () => setName(''))
  }

  const rename = (event: FormEvent, entry: ManagedEntry) => {
    event.preventDefault()
    if (!editing?.name.trim() || busy) return
    onRename(entry, editing.name.trim(), () => setEditing(null))
  }

  return (
    <Stack gap="3">
      <Stack as="ul" gap="1" listStyleType="none">
        {entries.map((entry) => (
          <Flex as="li" key={entry.id} align="center" gap="2" wrap="wrap" py="1">
            {editing?.id === entry.id ? (
              <Flex as="form" flex="1" gap="2" onSubmit={(event) => rename(event, entry)}>
                <Input
                  autoFocus
                  size="sm"
                  aria-label={t('tagsAndTypes.rename', { name: entry.name })}
                  maxLength={MAX_NAME_LENGTH}
                  value={editing.name}
                  onChange={(event) => setEditing({ id: entry.id, name: event.target.value })}
                  onKeyDown={(event) => event.key === 'Escape' && setEditing(null)}
                />
                <IconButton type="submit" size="sm" aria-label={t('form.save')} loading={busy}>
                  <LuCheck />
                </IconButton>
                <IconButton
                  size="sm"
                  variant="ghost"
                  aria-label={t('form.cancel')}
                  onClick={() => setEditing(null)}
                >
                  <LuX />
                </IconButton>
              </Flex>
            ) : (
              <>
                <Box flex="1" minW="40">
                  {renderName ? renderName(entry) : <Text fontWeight="medium">{entry.name}</Text>}
                </Box>
                {renderActions?.(entry)}
                <IconButton
                  size="xs"
                  variant="ghost"
                  aria-label={t('tagsAndTypes.rename', { name: entry.name })}
                  disabled={busy}
                  onClick={() => setEditing({ id: entry.id, name: entry.name })}
                >
                  <LuPencil />
                </IconButton>
                <IconButton
                  size="xs"
                  variant="ghost"
                  colorPalette="red"
                  aria-label={t('tagsAndTypes.delete', { name: entry.name })}
                  disabled={busy}
                  onClick={() => (entry.usage ? setDeleting(entry) : onDelete(entry.id))}
                >
                  <LuTrash2 />
                </IconButton>
              </>
            )}
          </Flex>
        ))}
      </Stack>
      <Flex as="form" gap="2" align="center" wrap="wrap" onSubmit={create}>
        <Input
          ref={newInput}
          flex="1"
          minW="40"
          size="sm"
          aria-label={newLabel}
          placeholder={newLabel}
          maxLength={MAX_NAME_LENGTH}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" size="sm" disabled={!name.trim()} loading={busy}>
          <LuPlus aria-hidden />
          {t('tagsAndTypes.add')}
        </Button>
      </Flex>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={deleting ? deleteTitle(deleting.name) : ''}
        description={deleting ? deleteDescription(deleting) : ''}
        confirmLabel={t('tagsAndTypes.confirmDelete')}
        busy={busy}
        onConfirm={() => deleting && onDelete(deleting.id, () => setDeleting(null))}
        finalFocusEl={() => newInput.current}
      />
    </Stack>
  )
}

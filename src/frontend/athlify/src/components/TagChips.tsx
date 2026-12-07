import { Flex, Tag } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { tagColorPalette } from '../lib/tagColors'

interface TagChipsProps {
  tags: readonly { id: string; name: string; color?: string | null }[]
  /** Chips shown on one line before "+N"; without it every chip flows in the parent's wrapping row. */
  limit?: number
}

export function TagChips({ tags, limit }: TagChipsProps) {
  const { t } = useTranslation()
  if (tags.length === 0) return null

  const singleLine = limit !== undefined
  const chipLayout = singleLine ? { flexShrink: 0 } : { maxW: 'full' }
  const labelLayout = singleLine ? {} : ({ lineClamp: 'none', overflowWrap: 'anywhere' } as const)
  const chips = tags.slice(0, limit).map((tag) => (
    <Tag.Root
      key={tag.id}
      size="sm"
      variant="subtle"
      colorPalette={tagColorPalette(tag.id, tag.color)}
      {...chipLayout}
    >
      <Tag.Label {...labelLayout}>{tag.name}</Tag.Label>
    </Tag.Root>
  ))

  if (!singleLine) return chips

  return (
    <Flex gap="1" wrap="nowrap" overflow="hidden" title={tags.map((tag) => tag.name).join(', ')}>
      {chips}
      {tags.length > limit && (
        <Tag.Root size="sm" variant="outline" flexShrink={0}>
          <Tag.Label>{t('tags.more', { count: tags.length - limit })}</Tag.Label>
        </Tag.Root>
      )}
    </Flex>
  )
}

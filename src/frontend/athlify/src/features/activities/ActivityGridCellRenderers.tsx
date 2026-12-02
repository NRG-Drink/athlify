import { Text } from '@chakra-ui/react'

/**
 * A mood or wind as its emoji; the label is its accessible name and tooltip. A value without an emoji
 * (newer than this client) shows its label, and a missing one "—".
 */
export function ActivityEmojiValue({ emoji, label }: { emoji: string | undefined; label: string }) {
  if (!emoji) return <>{label}</>
  return (
    <Text as="span" role="img" aria-label={label} title={label} fontSize="lg" lineHeight="1">
      {emoji}
    </Text>
  )
}

/** The colours a user can give a tag; each is a Chakra palette, so chips stay readable in both modes. */
export const TAG_COLORS = [
  'GRAY',
  'RED',
  'ORANGE',
  'YELLOW',
  'GREEN',
  'TEAL',
  'CYAN',
  'BLUE',
  'PURPLE',
  'PINK',
] as const

export type TagColor = (typeof TAG_COLORS)[number]

/** Palettes of tags without a chosen colour; the id picks one, so a tag looks the same everywhere. */
const AUTOMATIC_PALETTES = [
  'blue',
  'green',
  'orange',
  'purple',
  'pink',
  'teal',
  'cyan',
  'red',
  'yellow',
]

export function tagColorPalette(id: string, color?: string | null) {
  if (color) return color.toLowerCase()
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return AUTOMATIC_PALETTES[hash % AUTOMATIC_PALETTES.length]
}

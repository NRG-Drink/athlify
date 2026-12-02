/** Chakra palettes of tag chips; the id of a tag picks one, so a tag looks the same everywhere. */
const TAG_PALETTES = ['blue', 'green', 'orange', 'purple', 'pink', 'teal', 'cyan', 'red', 'yellow']

export function tagColorPalette(id: string) {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return TAG_PALETTES[hash % TAG_PALETTES.length]
}

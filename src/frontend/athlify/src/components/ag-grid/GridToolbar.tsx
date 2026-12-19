import { Box, Button, Flex, IconButton, Text } from '@chakra-ui/react'
import type { ReactNode, Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { LuFoldHorizontal, LuPlus, LuUnfoldHorizontal } from 'react-icons/lu'
import { usePageFullWidth } from '../../layouts/usePageFullWidth'
import { GridColumnPicker } from './GridColumnPicker'

type GridToolbarProps = {
  /**
   * Translation namespace holding `resultCount`, `add.open`, `columns.*` and `columnPicker.*`; it
   * also names the page for its remembered width.
   */
  namespace: string
  /** The columns the user can show or hide; leave out the action column. */
  columnIds: readonly string[]
  resultCount: number | null
  isCreating: boolean
  visibleColumns: string[]
  onCreate: () => void
  onColumnVisibleChange: (column: string, visible: boolean) => void
  /** Makes the result count focusable, so the focus can move there after a row was deleted. */
  countRef?: Ref<HTMLParagraphElement>
  /** The `columns.*` translation key of a column whose key differs from its id. */
  columnLabelKeys?: Readonly<Record<string, string>>
  /** Extra buttons shown before the add button. */
  actions?: ReactNode
}

/** Result count, add button and column picker above a grid. */
export function GridToolbar({
  namespace,
  columnIds,
  resultCount,
  isCreating,
  visibleColumns,
  onCreate,
  onColumnVisibleChange,
  countRef,
  columnLabelKeys = {},
  actions,
}: GridToolbarProps) {
  const { t } = useTranslation()
  const [fullWidth, setFullWidth] = usePageFullWidth(namespace)

  return (
    <Box
      display="grid"
      gridTemplateColumns={{ base: '1fr', sm: 'auto minmax(0, 1fr)' }}
      alignItems="center"
      gap="3"
    >
      <Text
        ref={countRef}
        tabIndex={countRef ? -1 : undefined}
        fontSize="sm"
        color="fg.muted"
        aria-live="polite"
        _focusVisible={countRef ? { outline: 'none' } : undefined}
      >
        {resultCount === null ? '' : t(`${namespace}.resultCount`, { count: resultCount })}
      </Text>
      <Flex wrap="wrap" justify={{ base: 'start', sm: 'end' }} gap="2">
        {actions}
        <Button size="sm" onClick={onCreate} loading={isCreating}>
          <LuPlus aria-hidden />
          {t(`${namespace}.add.open`)}
        </Button>
        <IconButton
          size="sm"
          variant="outline"
          hideBelow="xl"
          aria-label={t('layout.fullWidth')}
          aria-pressed={fullWidth}
          title={t('layout.fullWidth')}
          onClick={() => setFullWidth(!fullWidth)}
        >
          {fullWidth ? <LuFoldHorizontal aria-hidden /> : <LuUnfoldHorizontal aria-hidden />}
        </IconButton>
        <GridColumnPicker
          visibleColumns={visibleColumns}
          columns={columnIds.map((id) => ({
            id,
            label: t(`${namespace}.columns.${columnLabelKeys[id] ?? id}`),
          }))}
          openLabel={t(`${namespace}.columnPicker.open`)}
          dialogLabel={t(`${namespace}.columnPicker.label`)}
          onColumnVisibleChange={onColumnVisibleChange}
        />
      </Flex>
    </Box>
  )
}

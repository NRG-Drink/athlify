import { Button, Flex, Text } from '@chakra-ui/react'
import type { ReactNode, Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus } from 'react-icons/lu'
import { PageActions } from '../../layouts/PageActions'
import { ActionLabel } from '../ActionLabel'

type GridToolbarProps = {
  /** Translation namespace holding `resultCount` and `add.open`. */
  namespace: string
  resultCount: number | null
  isCreating: boolean
  onCreate: () => void
  /** Makes the result count focusable, so the focus can move there after a row was deleted. */
  countRef?: Ref<HTMLParagraphElement>
  /** Buttons for the selected rows, shown beside the result count. */
  actions?: ReactNode
}

/** Result count above a grid; its add button is the primary action of the page. */
export function GridToolbar({
  namespace,
  resultCount,
  isCreating,
  onCreate,
  countRef,
  actions,
}: GridToolbarProps) {
  const { t } = useTranslation()
  const addLabel = t(`${namespace}.add.open`)

  return (
    <Flex align="center" justify="space-between" wrap="wrap" gap="3">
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
      {actions}
      <PageActions slot="primary">
        <Button
          size="sm"
          h={{ base: '11', sm: '9' }}
          minW={{ base: '11', sm: '9' }}
          aria-label={addLabel}
          title={addLabel}
          onClick={onCreate}
          loading={isCreating}
        >
          <LuPlus aria-hidden />
          <ActionLabel>{addLabel}</ActionLabel>
        </Button>
      </PageActions>
    </Flex>
  )
}

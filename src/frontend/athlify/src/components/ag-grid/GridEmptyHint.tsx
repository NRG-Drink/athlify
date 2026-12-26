import { Button } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import type { IconType } from 'react-icons'
import { LuPlus, LuRotateCcw } from 'react-icons/lu'
import { PageEmptyState } from '../Page'

type GridEmptyHintProps = {
  /** Translation namespace holding `empty.*`. */
  namespace: string
  icon: IconType
  /** Whether filters can be the reason that nothing is shown. */
  filtered: boolean
  onShowAll: () => void
  onCreate: () => void
  isCreating?: boolean
}

export function GridEmptyHint({
  namespace,
  icon,
  filtered,
  onShowAll,
  onCreate,
  isCreating,
}: GridEmptyHintProps) {
  const { t } = useTranslation()

  if (filtered) {
    return (
      <PageEmptyState
        icon={icon}
        title={t(`${namespace}.empty.filteredTitle`)}
        message={t(`${namespace}.empty.filteredMessage`)}
        action={
          <Button onClick={onShowAll}>
            <LuRotateCcw aria-hidden />
            {t('pageControls.showAll')}
          </Button>
        }
      />
    )
  }

  return (
    <PageEmptyState
      icon={icon}
      title={t(`${namespace}.empty.title`)}
      message={t(`${namespace}.empty.message`)}
      action={
        <Button onClick={onCreate} loading={isCreating}>
          <LuPlus aria-hidden />
          {t(`${namespace}.empty.action`)}
        </Button>
      }
    />
  )
}

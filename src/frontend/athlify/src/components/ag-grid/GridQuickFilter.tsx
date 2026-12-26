import { Input, InputGroup } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuSearch } from 'react-icons/lu'
import type { GridPageFilterControls } from './useGridPageState'

export function GridQuickFilter({ filters }: { filters: GridPageFilterControls }) {
  const { t } = useTranslation()

  return (
    <InputGroup startElement={<LuSearch aria-hidden />}>
      <Input
        size="sm"
        h={{ base: '11', sm: '9' }}
        aria-label={t('pageControls.quickFilter')}
        placeholder={t('pageControls.quickFilter')}
        value={filters.quickFilter}
        onChange={(event) => filters.onQuickFilterChange(event.target.value)}
      />
    </InputGroup>
  )
}

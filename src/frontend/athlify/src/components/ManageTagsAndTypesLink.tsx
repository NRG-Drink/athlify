import { Link } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuExternalLink } from 'react-icons/lu'
import { Link as RouterLink } from 'react-router-dom'
import { paths } from '../navigation/paths'
import { keepEditorKeysExceptNavigation } from './ag-grid/gridKeyboard'

/** Opens the management page in a new tab, so a cell editor keeps its row. */
export function ManageTagsAndTypesLink() {
  const { t } = useTranslation()
  return (
    <Link asChild fontSize="xs" color="fg.muted" alignSelf="start">
      <RouterLink
        to={paths.tagsAndTypes}
        target="_blank"
        onKeyDown={keepEditorKeysExceptNavigation}
      >
        {t('tagsAndTypes.manage')}
        <LuExternalLink aria-hidden />
      </RouterLink>
    </Link>
  )
}

import { Badge, Box, Link, Stack, VisuallyHidden } from '@chakra-ui/react'
import { LuCheck } from 'react-icons/lu'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, NavLink, useLocation } from 'react-router-dom'
import { activitiesEntryPath } from '../features/activities/lastActivitiesView'
import { primaryNavItems } from '../navigation/navItems'
import { paths } from '../navigation/paths'
import { indicatorBar } from '../theme/indicator'
import { DueCountBadge } from './DueCountBadge'

interface NavLinksProps {
  /** Due maintenance cycles shown on the Garage entry; null while unknown. */
  dueCount: number | null
  direction?: 'row' | 'column'
  onNavigate?: () => void
}

// The active item is marked by a bar in the "indicator" gradient: in the
// header row it sits skewed on the header's bottom edge (like the logo's
// 20° lean), in the drawer column it runs vertically along the left edge.
const rowLinkStyles = {
  h: 'full',
  px: { base: '3', lg: '4' },
  color: 'fg.muted',
  _after: indicatorBar,
  _hover: { color: 'fg', textDecoration: 'none', _after: { opacity: 0.3 } },
  _currentPage: { color: 'colorPalette.fg', fontWeight: 'semibold', _after: { opacity: 1 } },
} as const

const columnLinkStyles = {
  h: '12',
  w: 'full',
  px: '4',
  borderRadius: 'l2',
  overflow: 'hidden',
  color: 'fg.muted',
  _after: {
    content: '""',
    position: 'absolute',
    insetY: '0',
    left: '0',
    w: '1',
    bgImage: 'indicatorDown',
    opacity: 0,
  },
  _hover: { bg: 'bg.muted', color: 'fg', textDecoration: 'none' },
  _currentPage: {
    bg: 'colorPalette.subtle',
    color: 'colorPalette.fg',
    fontWeight: 'semibold',
    _after: { opacity: 1 },
  },
} as const

/** Room for the due count, so the entries after Garage do not move when it arrives. */
const DUE_SLOT_WIDTH = '7'

export function NavLinks({ dueCount, direction = 'row', onNavigate }: NavLinksProps) {
  const { t } = useTranslation()
  const isRow = direction === 'row'
  const { pathname } = useLocation()

  return (
    <Stack
      as="ul"
      direction={direction}
      gap={isRow ? '0' : '1'}
      h={isRow ? 'full' : undefined}
      listStyleType="none"
      m="0"
      p="0"
    >
      {primaryNavItems.map((item) => {
        const due = item.id === 'garage' && dueCount ? dueCount : null
        const entry =
          item.path === paths.activities
            ? {
                as: RouterLink,
                to: activitiesEntryPath(pathname),
                'aria-current': pathname.startsWith(item.path) ? ('page' as const) : undefined,
              }
            : { as: NavLink, to: item.path }
        const { as: EntryLink, ...target } = entry

        return (
          <li key={item.id}>
            <Link
              asChild
              position="relative"
              display="flex"
              alignItems="center"
              gap="2"
              whiteSpace="nowrap"
              fontWeight="medium"
              textDecoration="none"
              focusVisibleRing="outside"
              {...(isRow ? rowLinkStyles : columnLinkStyles)}
            >
              <EntryLink {...target} onClick={onNavigate}>
                <Box
                  as="span"
                  display={isRow ? { base: 'none', lg: 'inline-flex' } : 'inline-flex'}
                >
                  <item.icon aria-hidden />
                </Box>
                <span>{t(item.labelKey)}</span>
                {due && (
                  <DueCountBadge
                    count={due}
                    minW={isRow ? DUE_SLOT_WIDTH : undefined}
                    justifyContent="center"
                    ms={isRow ? undefined : 'auto'}
                  />
                )}
                {isRow && item.id === 'garage' && !due && (
                  <Box
                    as="span"
                    aria-hidden
                    display="inline-flex"
                    justifyContent="center"
                    minW={DUE_SLOT_WIDTH}
                  >
                    {dueCount === 0 && (
                      <Badge px="1.5" bg="bg.muted" color="fg.muted">
                        <LuCheck />
                      </Badge>
                    )}
                  </Box>
                )}
                {due && <VisuallyHidden>{t('nav.dueMaintenance', { count: due })}</VisuallyHidden>}
              </EntryLink>
            </Link>
          </li>
        )
      })}
    </Stack>
  )
}

export function PrimaryNav({ dueCount }: Pick<NavLinksProps, 'dueCount'>) {
  const { t } = useTranslation()
  return (
    <Box as="nav" aria-label={t('nav.primaryLabel')} hideBelow="md" h="full">
      <NavLinks dueCount={dueCount} />
    </Box>
  )
}

import { Box, Container, Flex, Link, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { Wordmark } from '../components/Wordmark'
import { paths } from '../navigation/paths'
import { MobileNav } from './MobileNav'
import { PrimaryNav } from './PrimaryNav'
import { useActiveNavItem } from './useActiveNavItem'
import { useDueMaintenanceCount } from './useDueMaintenanceCount'
import { UserMenu } from './UserMenu'

export function AppHeader() {
  const { t } = useTranslation()
  const dueCount = useDueMaintenanceCount()
  const activeItem = useActiveNavItem()

  return (
    <Box
      as="header"
      position="sticky"
      top="0"
      zIndex="sticky"
      borderBottomWidth="1px"
      bg="bg.panel/80"
      backdropFilter="blur(8px)"
    >
      <Container maxW="7xl">
        <Flex h="16" align="center" gap={{ base: '2', md: '8' }}>
          <MobileNav dueCount={dueCount} />
          <Link
            asChild
            display="flex"
            color="fg"
            textDecoration="none"
            focusVisibleRing="outside"
            _hover={{ textDecoration: 'none' }}
          >
            <RouterLink to={paths.dashboard}>
              <Wordmark compactBelowMd />
            </RouterLink>
          </Link>
          {activeItem && (
            <Text hideFrom="md" fontWeight="semibold" truncate>
              {t(activeItem.labelKey)}
            </Text>
          )}
          <PrimaryNav dueCount={dueCount} />
          <Box ms="auto">
            <UserMenu />
          </Box>
        </Flex>
      </Container>
    </Box>
  )
}

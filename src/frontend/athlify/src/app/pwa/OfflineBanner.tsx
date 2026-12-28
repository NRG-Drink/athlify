import { Box, Flex } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { PAGE_BOTTOM_SPACE } from '../../lib/pageBottomSpace'
import { useOnlineStatus } from './useOnlineStatus'

export function OfflineBanner() {
  const { t } = useTranslation()
  const online = useOnlineStatus()

  return (
    <Flex
      role="status"
      position="fixed"
      insetInline="4"
      top={{ base: '2', md: 'auto' }}
      bottom={{ base: 'auto', md: PAGE_BOTTOM_SPACE }}
      justify={{ base: 'center', md: 'flex-start' }}
      zIndex="banner"
      pointerEvents="none"
    >
      {!online && (
        <Box
          maxW="xs"
          bg="bg.panel"
          color="fg"
          borderWidth="1px"
          borderColor="border"
          borderRadius="l3"
          boxShadow="md"
          px="4"
          py="2"
          textStyle="sm"
        >
          {t('pwa.offline')}
        </Box>
      )}
    </Flex>
  )
}

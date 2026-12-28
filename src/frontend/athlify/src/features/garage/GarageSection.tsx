import { Badge, Box, Flex, Grid, Heading, IconButton, VisuallyHidden } from '@chakra-ui/react'
import type { ReactNode, Ref } from 'react'
import { useTranslation } from 'react-i18next'
import type { IconType } from 'react-icons'
import { LuArchive, LuArrowLeft, LuPlus } from 'react-icons/lu'

interface GarageSectionProps {
  /** The id of the section heading. */
  id: string
  title: string
  /** How many items the section shows; hidden at zero and while unknown. */
  count?: number | null
  /** Whether a line separates the section from what is above it. */
  divided?: boolean
  back?: {
    label: string
    onClick: () => void
  }
  /** A view option of the section, next to its actions. */
  toggle?: {
    label: string
    icon: IconType
    pressed: boolean
    onToggle: () => void
  }
  add?: {
    label: string
    onClick: () => void
    disabled?: boolean
  }
  addRef?: Ref<HTMLButtonElement>
  outOfService?: {
    label: string
    count: number
    pressed: boolean
    onToggle: () => void
  }
  children: ReactNode
}

export function GarageSection({
  id,
  title,
  count,
  divided = true,
  back,
  toggle,
  add,
  addRef,
  outOfService,
  children,
}: GarageSectionProps) {
  const { t } = useTranslation()
  const outOfServiceLabel =
    outOfService && outOfService.count > 0
      ? t('garage.section.withCount', { label: outOfService.label, count: outOfService.count })
      : outOfService?.label

  return (
    <Grid
      as="section"
      aria-labelledby={id}
      templateColumns={{ base: 'minmax(0, 1fr)', md: '2.5rem minmax(0, 1fr)' }}
      gap={{ base: '3', md: '4' }}
      borderTopWidth={{ md: divided ? '1px' : '0' }}
      borderColor="border"
      pt={{ md: divided ? '3' : '0' }}
    >
      <Flex
        direction={{ base: 'row', md: 'column-reverse' }}
        align="center"
        justify={{ base: 'space-between', md: 'flex-end' }}
        gap="3"
        minH={{ base: '9', md: '0' }}
      >
        <Flex
          direction={{ base: 'row', md: 'column-reverse' }}
          align={{ base: 'flex-start', md: 'center' }}
          gap={{ base: '1.5', md: '2' }}
          my={{ md: 'auto' }}
        >
          <Heading
            id={id}
            as="h2"
            size="xl"
            scrollMarginTop="20"
            writingMode={{ md: 'vertical-rl' }}
            transform={{ md: 'rotate(180deg)' }}
          >
            {title}
          </Heading>
          {!!count && (
            <Badge
              bg="bg.muted"
              color="fg.muted"
              borderRadius="full"
              justifyContent="center"
              minW="5"
            >
              <span aria-hidden>{count}</span>
              <VisuallyHidden>{t('garage.section.count', { count })}</VisuallyHidden>
            </Badge>
          )}
        </Flex>
        <Flex direction={{ base: 'row', md: 'column' }} gap="2">
          {back && (
            <IconButton
              variant="outline"
              size="sm"
              aria-label={back.label}
              title={back.label}
              onClick={back.onClick}
            >
              <LuArrowLeft aria-hidden />
            </IconButton>
          )}
          {add && (
            <IconButton
              ref={addRef}
              variant="outline"
              size="sm"
              aria-label={add.label}
              title={add.label}
              disabled={add.disabled}
              onClick={add.onClick}
            >
              <LuPlus aria-hidden />
            </IconButton>
          )}
          {toggle && (
            <IconButton
              variant={toggle.pressed ? 'solid' : 'outline'}
              size="sm"
              aria-label={toggle.label}
              title={toggle.label}
              aria-pressed={toggle.pressed}
              onClick={toggle.onToggle}
            >
              <toggle.icon aria-hidden />
            </IconButton>
          )}
          {outOfService && (
            <Box position="relative">
              <IconButton
                variant={outOfService.pressed ? 'solid' : 'outline'}
                size="sm"
                aria-label={outOfServiceLabel}
                title={outOfServiceLabel}
                aria-pressed={outOfService.pressed}
                onClick={outOfService.onToggle}
              >
                <LuArchive aria-hidden />
              </IconButton>
              {outOfService.count > 0 && (
                <Box
                  as="span"
                  aria-hidden
                  position="absolute"
                  top="-1.5"
                  insetEnd="-1.5"
                  minW="4"
                  px="1"
                  borderRadius="full"
                  bg="bg.muted"
                  borderWidth="1px"
                  borderColor="border"
                  textStyle="xs"
                  textAlign="center"
                  pointerEvents="none"
                >
                  {outOfService.count}
                </Box>
              )}
            </Box>
          )}
        </Flex>
      </Flex>
      <Box minW="0">{children}</Box>
    </Grid>
  )
}

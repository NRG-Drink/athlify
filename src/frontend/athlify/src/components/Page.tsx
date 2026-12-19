import {
  Alert,
  Button,
  EmptyState,
  Flex,
  Heading,
  Spinner,
  Stack,
  VisuallyHidden,
} from '@chakra-ui/react'
import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { IconType } from 'react-icons'
import { LuInbox } from 'react-icons/lu'

export type PageStatus = 'ready' | 'loading' | 'empty' | 'error'

export interface PageProps {
  title: string
  /** Keeps the title for assistive technology only; for pages the Primary Navigation already names. */
  hideTitle?: boolean
  actions?: ReactNode
  status?: PageStatus
  emptyMessage?: string
  errorMessage?: string
  onRetry?: () => void
  children?: ReactNode
}

export function LoadingIndicator() {
  const { t } = useTranslation()
  return (
    <Flex role="status" justify="center" py="16">
      <Spinner size="lg" color="colorPalette.solid" />
      <VisuallyHidden>{t('page.loading')}</VisuallyHidden>
    </Flex>
  )
}

export interface PageEmptyStateProps {
  message?: string
  /** Decorative icon; defaults to an inbox. */
  icon?: IconType
  title?: string
  /** The page's primary action, repeated where the user would otherwise be stuck. */
  action?: ReactNode
}

export function PageEmptyState({
  message,
  icon: Icon = LuInbox,
  title,
  action,
}: PageEmptyStateProps) {
  const { t } = useTranslation()
  return (
    <EmptyState.Root borderWidth="1px" borderStyle="dashed" borderRadius="l3">
      <EmptyState.Content>
        <EmptyState.Indicator
          bg="colorPalette.subtle"
          color="colorPalette.fg"
          borderRadius="l3"
          p="3"
        >
          <Icon aria-hidden />
        </EmptyState.Indicator>
        {title && <EmptyState.Title>{title}</EmptyState.Title>}
        <EmptyState.Description>{message ?? t('page.empty')}</EmptyState.Description>
        {action}
      </EmptyState.Content>
    </EmptyState.Root>
  )
}

export interface PageErrorStateProps {
  message?: string
  onRetry?: () => void
}

export function PageErrorState({ message, onRetry }: PageErrorStateProps) {
  const { t } = useTranslation()
  return (
    <Alert.Root status="error" role="alert" alignItems="center">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Description>{message ?? t('page.error')}</Alert.Description>
      </Alert.Content>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          {t('page.retry')}
        </Button>
      )}
    </Alert.Root>
  )
}

export function Page({
  title,
  hideTitle = false,
  actions,
  status = 'ready',
  emptyMessage,
  errorMessage,
  onRetry,
  children,
}: PageProps) {
  useEffect(() => {
    document.title = `${title} · Athlify`
  }, [title])

  return (
    <Stack gap={hideTitle ? '4' : '8'}>
      {hideTitle && (
        <VisuallyHidden asChild>
          <h1>{title}</h1>
        </VisuallyHidden>
      )}
      {(!hideTitle || actions) && (
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'stretch', sm: 'flex-end' }}
          justify={hideTitle ? 'flex-end' : 'space-between'}
          gap="4"
        >
          {!hideTitle && (
            <Heading as="h1" fontSize={{ base: '2rem', md: '2.5rem' }} lineHeight="1.1">
              {title}
            </Heading>
          )}
          {actions && (
            <Flex gap="2" wrap="wrap">
              {actions}
            </Flex>
          )}
        </Flex>
      )}

      {status === 'loading' && <LoadingIndicator />}

      {status === 'empty' && <PageEmptyState message={emptyMessage} />}

      {status === 'error' && <PageErrorState message={errorMessage} onRetry={onRetry} />}

      {status === 'ready' && children}
    </Stack>
  )
}

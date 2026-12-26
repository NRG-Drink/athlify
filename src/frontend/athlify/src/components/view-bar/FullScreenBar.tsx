import { Button, Flex, Heading, Kbd, VisuallyHidden } from '@chakra-ui/react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuChevronUp, LuMinimize2 } from 'react-icons/lu'
import { useActiveNavItem } from '../../layouts/useActiveNavItem'
import { useDockedLayout } from '../../layouts/useDockedLayout'
import { useTableFullScreen } from '../../layouts/useTableFullScreen'

/** Where Escape belongs to the control itself, and the popups it closes first. */
const OWNS_ESCAPE = 'input, textarea, select, [contenteditable="true"], .ag-cell-inline-editing'
const OPEN_POPUP = [
  '[role="dialog"][data-state="open"]',
  '[role="alertdialog"][data-state="open"]',
  '[role="menu"][data-state="open"]',
  '[role="listbox"][data-state="open"]',
  '.ag-popup-child',
].join()

interface FullScreenBarProps {
  folded: boolean
  onFoldedChange: (folded: boolean) => void
  /** How many filters are set, shown on the fold button. */
  filterCount: number
}

/** The head of the full screen view: the page's name, the fold of the filters and the way out. */
export function FullScreenBar({ folded, onFoldedChange, filterCount }: FullScreenBarProps) {
  const { t } = useTranslation()
  const phone = useDockedLayout()
  const page = useActiveNavItem()
  const { exit } = useTableFullScreen()
  const exitRef = useRef<HTMLButtonElement>(null)
  const exitLabel = t('layout.fullScreen.exit')
  const foldLabel = t('layout.fullScreen.filters')

  useEffect(() => exitRef.current?.focus(), [])

  useEffect(() => {
    // Capture, so that an open popup is still there when this looks for it.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (event.target instanceof Element && event.target.closest(OWNS_ESCAPE)) return
      if (document.querySelector(OPEN_POPUP)) return
      exit()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [exit])

  return (
    <Flex align="center" gap="3" minW="0">
      {page && (
        <Heading as="p" size="md">
          {t(page.labelKey)}
        </Heading>
      )}
      <VisuallyHidden role="status">{t('layout.fullScreen.active')}</VisuallyHidden>
      {!phone && (
        <Button
          size="sm"
          variant="ghost"
          bg="bg.muted"
          color="fg"
          aria-expanded={!folded}
          onClick={() => onFoldedChange(!folded)}
        >
          {folded ? <LuChevronDown aria-hidden /> : <LuChevronUp aria-hidden />}
          {filterCount > 0 ? `${foldLabel} (${filterCount})` : foldLabel}
        </Button>
      )}
      <Button
        ref={exitRef}
        ms="auto"
        size="sm"
        h={phone ? '11' : undefined}
        minW={phone ? '11' : undefined}
        variant="ghost"
        bg="bg.muted"
        color="fg"
        aria-label={exitLabel}
        title={`${exitLabel} (Esc)`}
        onClick={exit}
      >
        <LuMinimize2 aria-hidden />
        {!phone && (
          <>
            {exitLabel}
            <Kbd size="sm" aria-hidden>
              Esc
            </Kbd>
          </>
        )}
      </Button>
    </Flex>
  )
}

import { Box, Portal } from '@chakra-ui/react'
import { useCallback, type ReactNode } from 'react'
import { PAGE_BOTTOM_SPACE_PROPERTY } from '../../lib/pageBottomSpace'

/** Space kept between the page content and the dock. */
const GAP = '0.5rem'

export function ViewBarDock({ children }: { children: ReactNode }) {
  const reserveSpace = useCallback((element: HTMLDivElement | null) => {
    if (!element) return
    const { style } = document.documentElement
    const measure = () =>
      style.setProperty(PAGE_BOTTOM_SPACE_PROPERTY, `calc(${element.offsetHeight}px + ${GAP})`)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      observer.disconnect()
      style.removeProperty(PAGE_BOTTOM_SPACE_PROPERTY)
    }
  }, [])

  return (
    <Portal>
      <Box
        ref={reserveSpace}
        colorPalette="brand"
        position="fixed"
        bottom="0"
        insetInline="0"
        zIndex="docked"
        bg="bg.panel"
        borderTopWidth="1px"
        borderColor="border.emphasized"
        px="3"
        pt="2.5"
        pb="calc(0.625rem + env(safe-area-inset-bottom))"
      >
        {children}
      </Box>
    </Portal>
  )
}

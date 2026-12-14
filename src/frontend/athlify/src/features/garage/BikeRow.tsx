import { Box, IconButton, chakra } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronRight } from 'react-icons/lu'
import { BicycleCard } from './BicycleCard'
import type { Bike, Gadget } from './garageTypes'

interface BikeRowProps {
  items: readonly Bike[]
  /** The gadgets in use, from which each card picks its mounted ones. */
  gadgets: readonly Gadget[]
  photoVersion: number
  /** The item a deep link points at. */
  highlightedId: string | null
  scrollToHighlighted: boolean
  onOpen: (item: Bike) => void
}

export function BikeRow({
  items,
  gadgets,
  photoVersion,
  highlightedId,
  scrollToHighlighted,
  onOpen,
}: BikeRowProps) {
  const { t } = useTranslation()
  const row = useRef<HTMLUListElement>(null)
  const [hasMore, setHasMore] = useState(false)

  useEffect(() => {
    const element = row.current
    if (!element) return
    const measure = () =>
      setHasMore(element.scrollLeft + element.clientWidth < element.scrollWidth - 1)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    element.addEventListener('scroll', measure)
    measure()
    return () => {
      observer.disconnect()
      element.removeEventListener('scroll', measure)
    }
  }, [items.length])

  const showMore = () =>
    row.current?.scrollBy({ left: row.current.clientWidth * 0.8, behavior: 'smooth' })

  return (
    <Box position="relative">
      <chakra.ul
        ref={row}
        role="list"
        display="flex"
        listStyleType="none"
        gap="3"
        overflowX="auto"
        scrollSnapType="x mandatory"
        pb="1"
      >
        {items.map((bicycle) => (
          <Box
            as="li"
            key={bicycle.id}
            flex="0 0 auto"
            w={{ base: '85%', sm: '18rem' }}
            scrollSnapAlign="start"
          >
            <BicycleCard
              bicycle={bicycle}
              gadgets={gadgets.filter((gadget) =>
                gadget.bikes.some((bike) => bike.id === bicycle.id),
              )}
              photoVersion={photoVersion}
              highlighted={bicycle.id === highlightedId}
              scrollTo={scrollToHighlighted && bicycle.id === highlightedId}
              onOpen={() => onOpen(bicycle)}
            />
          </Box>
        ))}
      </chakra.ul>
      {hasMore && (
        <IconButton
          display={{ base: 'none', md: 'inline-flex' }}
          position="absolute"
          insetEnd="2"
          top="50%"
          transform="translateY(-50%)"
          borderRadius="full"
          variant="outline"
          bg="bg.panel"
          aria-label={t('garage.bicycles.scrollMore')}
          onClick={showMore}
        >
          <LuChevronRight aria-hidden />
        </IconButton>
      )}
    </Box>
  )
}

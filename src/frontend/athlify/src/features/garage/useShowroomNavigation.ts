import { useLayoutEffect, useRef } from 'react'
import { createSearchParams, useLocation, useNavigate } from 'react-router-dom'
import { paths } from '../../navigation/paths'

interface ShowroomState {
  fromGallery?: boolean
}

export function useShowroomNavigation(focusedId: string | null) {
  const navigate = useNavigate()
  const state = useLocation().state as ShowroomState | null
  const left = useRef<{ scrollY: number; id: string } | null>(null)

  useLayoutEffect(() => {
    const gallery = left.current
    if (focusedId !== null || !gallery) return
    left.current = null
    window.scrollTo(0, gallery.scrollY)
    document
      .querySelector<HTMLElement>(`[data-equipment-id="${CSS.escape(gallery.id)}"]`)
      ?.focus({ preventScroll: true })
  }, [focusedId])

  const open = (id: string) => {
    if (focusedId === null) left.current = { scrollY: window.scrollY, id }
    void navigate(
      { pathname: paths.garageShowroom, search: `?${createSearchParams({ equipment: id })}` },
      focusedId === null
        ? { state: { fromGallery: true } satisfies ShowroomState }
        : { replace: true, state },
    )
  }

  const leave = () => void navigate(paths.garage, { replace: true })

  const back = () => {
    if (state?.fromGallery) void navigate(-1)
    else leave()
  }

  return { open, back, leave }
}

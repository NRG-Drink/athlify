import { useLocation } from 'react-router-dom'
import { primaryNavItems } from '../navigation/navItems'

/** The Primary Navigation entry of the current page; undefined for pages outside it. */
export function useActiveNavItem() {
  const { pathname } = useLocation()
  return primaryNavItems.find(({ path }) => pathname === path || pathname.startsWith(`${path}/`))
}

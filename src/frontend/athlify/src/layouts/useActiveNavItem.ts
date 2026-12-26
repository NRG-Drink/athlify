import { useLocation } from 'react-router-dom'
import { primaryNavItems } from '../navigation/navItems'

export function useActiveNavItem() {
  const { pathname } = useLocation()
  return primaryNavItems.find(({ path }) => pathname === path || pathname.startsWith(`${path}/`))
}

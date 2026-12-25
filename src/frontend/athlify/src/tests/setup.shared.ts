import { afterEach } from 'vitest'
import { invalidateRefreshRequests } from '../auth/refresh'
import { invalidateSessionRequests } from '../auth/sessionRequests'
import { tokenStore } from '../auth/tokenStore'

afterEach(() => {
  invalidateSessionRequests()
  invalidateRefreshRequests()
  tokenStore.clear()
})

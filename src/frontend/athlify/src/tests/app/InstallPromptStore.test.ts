import { describe, expect, it, vi } from 'vitest'
import { InstallPromptStore } from '../../app/pwa/InstallPromptStore'

const offerInstallation = (prompt = vi.fn().mockResolvedValue(undefined)) => {
  window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt }))
  return prompt
}

describe('InstallPromptStore', () => {
  it('uses an offer only once', async () => {
    const store = new InstallPromptStore(window)
    const prompt = offerInstallation()

    await store.install()
    await store.install()

    expect(prompt).toHaveBeenCalledOnce()
    expect(store.canInstall()).toBe(false)
  })

  it('withdraws the offer once the application is installed', () => {
    const store = new InstallPromptStore(window)
    const listener = vi.fn()
    store.subscribe(listener)
    offerInstallation()
    expect(store.canInstall()).toBe(true)

    window.dispatchEvent(new Event('appinstalled'))

    expect(store.canInstall()).toBe(false)
    expect(listener).toHaveBeenCalledTimes(2)
  })
})

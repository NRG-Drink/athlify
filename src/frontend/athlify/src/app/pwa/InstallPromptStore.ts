/** The event of Chromium browsers that carries their install dialog; TypeScript's DOM types lack it. */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
}

export class InstallPromptStore {
  private promptEvent: BeforeInstallPromptEvent | null = null
  private readonly listeners = new Set<() => void>()

  constructor(target: Window) {
    target.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault()
      this.set(event as BeforeInstallPromptEvent)
    })
    target.addEventListener('appinstalled', () => this.set(null))
  }

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  readonly canInstall = () => this.promptEvent !== null

  readonly install = async () => {
    const event = this.promptEvent
    this.set(null)
    await event?.prompt()
  }

  private set(event: BeforeInstallPromptEvent | null) {
    this.promptEvent = event
    this.listeners.forEach((listener) => listener())
  }
}

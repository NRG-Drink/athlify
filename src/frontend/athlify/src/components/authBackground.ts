import ride1Desktop from '../assets/auth/ride-1-desktop.webp'
import ride1Phone from '../assets/auth/ride-1-phone.webp'
import ride2Desktop from '../assets/auth/ride-2-desktop.webp'
import ride2Phone from '../assets/auth/ride-2-phone.webp'

/** One background photo of the pages before sign-in, in a desktop and a phone size. */
export type AuthBackground = { desktop: string; phone: string }

export const authBackgrounds: readonly AuthBackground[] = [
  { desktop: ride1Desktop, phone: ride1Phone },
  { desktop: ride2Desktop, phone: ride2Phone },
]

export function pickAuthBackground(random: () => number = Math.random): AuthBackground {
  return authBackgrounds[Math.floor(random() * authBackgrounds.length)]
}

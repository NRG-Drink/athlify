const DEFAULT_HELP_SITE_URL = 'https://nrg-drink.github.io/athlify/'

/** The address of the help site; `VITE_HELP_SITE_URL` replaces it when the frontend is built. */
export const helpSiteUrl = import.meta.env.VITE_HELP_SITE_URL || DEFAULT_HELP_SITE_URL

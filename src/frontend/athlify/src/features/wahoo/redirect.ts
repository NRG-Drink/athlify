/** Leaves the app for another page; a module of its own so that tests can replace it. */
export const redirectTo = (url: string) => window.location.assign(url)

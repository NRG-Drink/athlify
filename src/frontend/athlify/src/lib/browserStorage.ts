/** The stored text, or null when there is none or the browser storage fails. */
export function readStored(key: string, failureMessage: string) {
  try {
    return window.localStorage.getItem(key)
  } catch (error) {
    console.error(failureMessage, error)
    return null
  }
}

/** Stores the text, or removes the key for null; a failing storage is only logged. */
export function writeStored(key: string, value: string | null, failureMessage: string) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch (error) {
    console.error(failureMessage, error)
  }
}

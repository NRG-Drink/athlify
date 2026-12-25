export function readStored(key: string, failureMessage: string) {
  try {
    return window.localStorage.getItem(key)
  } catch (error) {
    console.error(failureMessage, error)
    return null
  }
}

export function writeStored(key: string, value: string | null, failureMessage: string) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch (error) {
    console.error(failureMessage, error)
  }
}

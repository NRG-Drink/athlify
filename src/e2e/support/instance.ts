/** The account the first-run setup creates on the throwaway instance. */
export const administrator = {
  firstName: 'Erika',
  lastName: 'Muster',
  username: 'e2e-admin',
  password: 'E2e-Journey-Password-1',
}

export function requiredVariable(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set. Run the journeys with scripts/test-e2e.sh.`)
  return value
}

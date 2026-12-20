import { expect, test } from '@playwright/test'
import { requiredVariable } from '../support/instance'
import { administrator, demoUser } from './demo'

test('create the demo account', async ({ request }) => {
  const setup = await request.post('/auth/setup', {
    data: { ...administrator, token: requiredVariable('E2E_SETUP_TOKEN') },
  })
  expect(setup.status(), await setup.text()).toBeLessThan(300)

  const signIn = await request.post('/auth/login', { data: administrator })
  expect(signIn.ok()).toBeTruthy()
  const { token } = (await signIn.json()) as { token: string }

  const created = await request.post('/graphql', {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      query: 'mutation ($input: CreateUserInput!) { createUser(input: $input) { id } }',
      variables: { input: { ...demoUser, role: 'USER' } },
    },
  })
  expect(await created.json()).not.toHaveProperty('errors')
})

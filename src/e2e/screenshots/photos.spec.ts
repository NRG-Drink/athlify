import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { demoUser } from './demo'
import { bikePictures, gadgetPictures } from './pictures'

const kinds = [
  { query: 'bikes', pictures: bikePictures },
  { query: 'gadgets', pictures: gadgetPictures },
]

async function signIn(request: APIRequestContext) {
  const response = await request.post('/auth/login', { data: demoUser })
  expect(response.ok()).toBeTruthy()
  const { token } = (await response.json()) as { token: string }
  return { Authorization: `Bearer ${token}` }
}

async function render(page: Page, svg: string) {
  await page.setContent(`<body style="margin:0">${svg}</body>`)
  return page.locator('svg').screenshot()
}

test('upload the drawn pictures of the bikes and gadgets', async ({ page, request }) => {
  const headers = await signIn(request)

  for (const { query, pictures } of kinds) {
    const response = await request.post('/graphql', {
      headers,
      data: { query: `{ ${query} { nodes { uid model } } }` },
    })
    const body = (await response.json()) as {
      data: Record<string, { nodes: { uid: string; model: string }[] }>
    }

    for (const { uid, model } of body.data[query].nodes) {
      const picture = pictures[model]
      expect(picture, `no picture for ${model}`).toBeDefined()
      const upload = await request.put(`/api/${query}/${uid}/photo`, {
        headers: { ...headers, 'Content-Type': 'image/png' },
        data: await render(page, picture),
      })
      expect(upload.ok(), await upload.text()).toBeTruthy()
    }
  }
})

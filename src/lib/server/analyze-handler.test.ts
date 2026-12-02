import { afterEach, describe, expect, it } from 'vitest'
import { handleAnalyzeRequest } from './analyze-handler.server'
import { createJpegBase } from '../../test-utils/images'

const ORIGINAL_ENV = { ...process.env }

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) delete process.env[key]
  }
  Object.assign(process.env, ORIGINAL_ENV)
})

function setEnv(values: Record<string, string>): void {
  for (const [key, value] of Object.entries(values)) process.env[key] = value
}

function formWith(
  file?: Uint8Array<ArrayBuffer>,
  name = 'photo.jpg',
): { form: FormData; headers: Headers } {
  const form = new FormData()
  if (file) {
    form.append('original', new File([file], name, { type: 'image/jpeg' }))
  } else {
    form.append('note', 'no image')
  }
  return { form, headers: new Headers() }
}

function post(body: FormData, headers: Record<string, string> = {}): Request {
  return new Request('http://localhost:3000/api/analyze', {
    method: 'POST',
    body,
    headers,
  })
}

describe('analyze HTTP handler', () => {
  it('blocks cross-site requests before parsing the upload', async () => {
    const { form } = formWith(await createJpegBase())
    const response = await handleAnalyzeRequest(
      post(form, { 'sec-fetch-site': 'cross-site' }),
    )
    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'cross_origin_blocked' },
    })
  })

  it('blocks mismatched Origin headers', async () => {
    const { form } = formWith(await createJpegBase())
    const response = await handleAnalyzeRequest(
      post(form, { origin: 'https://evil.example' }),
    )
    expect(response.status).toBe(403)
  })

  it('accepts an Origin that matches the forwarded host', async () => {
    setEnv({
      VERITY_AI_PROVIDER: 'openai',
      VERITY_AI_MODEL: 'gpt-4.1-mini',
      VERITY_AI_API_KEY: 'test-key',
    })
    const { form } = formWith(undefined)
    const response = await handleAnalyzeRequest(
      post(form, {
        origin: 'https://verity.example',
        'x-forwarded-host': 'verity.example',
      }),
    )
    // The empty form fails later in validation, not with a cross-origin error.
    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toMatchObject({ error: { code: 'invalid_request' } })
  })

  it('requires multipart form data', async () => {
    const response = await handleAnalyzeRequest(
      new Request('http://localhost:3000/api/analyze', {
        method: 'POST',
        body: 'plain',
        headers: { 'content-type': 'text/plain' },
      }),
    )
    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'invalid_request' },
    })
  })

  it('rejects requests that declare an oversized body', async () => {
    setEnv({ VERITY_RATE_LIMIT_MAX: '10' })
    const response = await handleAnalyzeRequest(
      new Request('http://localhost:3000/api/analyze', {
        method: 'POST',
        body: 'x',
        headers: {
          'content-type': 'multipart/form-data; boundary=x',
          'content-length': String(40 * 1024 * 1024),
        },
      }),
    )
    expect(response.status).toBe(413)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'file_too_large' },
    })
  })

  it('rejects unreadable image bytes after configuration and rate checks', async () => {
    setEnv({
      VERITY_AI_PROVIDER: 'openai',
      VERITY_AI_MODEL: 'gpt-4.1-mini',
      VERITY_AI_API_KEY: 'test-key',
      VERITY_RATE_LIMIT_MAX: '50',
    })
    const { form } = formWith(new TextEncoder().encode('not really a photo'))
    const response = await handleAnalyzeRequest(post(form))
    expect(response.status).toBe(415)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'invalid_file' },
    })
  })

  it('enforces the sliding-window rate limit with a retry hint', async () => {
    setEnv({
      VERITY_AI_PROVIDER: 'openai',
      VERITY_AI_MODEL: 'gpt-4.1-mini',
      VERITY_AI_API_KEY: 'test-key',
      VERITY_RATE_LIMIT_MAX: '1',
      VERITY_RATE_LIMIT_WINDOW_MS: '600000',
    })

    const first = formWith(undefined)
    const firstResponse = await handleAnalyzeRequest(post(first.form))
    expect(firstResponse.status).toBe(400)

    const second = formWith(undefined)
    const secondResponse = await handleAnalyzeRequest(post(second.form))
    expect(secondResponse.status).toBe(429)
    expect(Number(secondResponse.headers.get('retry-after'))).toBeGreaterThan(0)
    await expect(secondResponse.json()).resolves.toMatchObject({
      error: { code: 'rate_limited', retryable: true },
    })
  })

  it('returns a configuration error rather than fake results', async () => {
    const saved = { ...process.env }
    delete process.env.VERITY_AI_API_KEY
    delete process.env.VERITY_AI_MODEL
    delete process.env.VERITY_AI_BASE_URL
    process.env.VERITY_AI_PROVIDER = 'openai'
    process.env.VERITY_AI_ALLOW_NO_KEY = ''
    process.env.VERITY_RATE_LIMIT_MAX = '50'

    const { form } = formWith(await createJpegBase())
    const response = await handleAnalyzeRequest(post(form))
    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'not_configured' },
    })
    Object.assign(process.env, saved)
  })
})

import { describe, expect, it } from 'vitest'
import { ApiError } from './api-error'
import { requestModelAnalysis } from './ai-client.server'
import type { AiConfig } from './ai-config.server'

function config(overrides: Partial<AiConfig> = {}): AiConfig {
  return {
    configured: true,
    missing: [],
    errors: [],
    provider: 'openai',
    providerLabel: 'OpenAI',
    baseUrl: 'https://api.example.test/v1',
    apiKey: 'test-key',
    model: 'gpt-4.1-mini',
    timeoutMs: 5_000,
    maxOutputTokens: 1400,
    maxTokensParam: 'max_completion_tokens',
    jsonMode: 'json_schema',
    temperature: null,
    allowUnverifiedCapabilities: false,
    rateLimitMax: 10,
    rateLimitWindowMs: 600_000,
    maxConcurrent: 2,
    ...overrides,
  }
}

const image = { buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]), format: 'jpeg' as const }

function chatResponse(content: unknown): Response {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

async function expectApiError(promise: Promise<unknown>, code: string): Promise<ApiError> {
  try {
    await promise
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).code).toBe(code)
    return error as ApiError
  }
  throw new Error(`expected ApiError ${code}`)
}

describe('AI client request construction', () => {
  it('sends the image as a data URL and requests strict structured JSON', async () => {
    let captured: { url: string; init: RequestInit } | null = null
    const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
      captured = { url: String(url), init: init ?? {} }
      return chatResponse('{"ai_probability":42}')
    }) as typeof fetch

    const result = await requestModelAnalysis(
      { config: config(), image, userText: 'Analyze this.' },
      fetchImpl,
    )

    expect(result).toEqual({ ai_probability: 42 })
    expect(captured).not.toBeNull()
    expect(captured!.url).toBe('https://api.example.test/v1/chat/completions')
    const body = JSON.parse(String(captured!.init.body)) as {
      model: string
      messages: Array<{ role: string; content: unknown }>
      response_format: { type: string; json_schema?: { strict?: boolean } }
      max_completion_tokens: number
      temperature?: number
    }
    expect(body.model).toBe('gpt-4.1-mini')
    expect(body.response_format.type).toBe('json_schema')
    expect(body.response_format.json_schema?.strict).toBe(true)
    expect(body.max_completion_tokens).toBe(1400)
    expect(body.temperature).toBeUndefined()
    const userContent = body.messages[1]!.content as Array<Record<string, unknown>>
    expect(userContent[0]).toMatchObject({ type: 'text', text: 'Analyze this.' })
    expect(userContent[1]).toMatchObject({ type: 'image_url' })
    expect((userContent[1]!.image_url as { url: string }).url).toMatch(/^data:image\/jpeg;base64,/)
    const headers = captured!.init.headers as Record<string, string>
    expect(headers.authorization).toBe('Bearer test-key')
  })

  it('uses max_tokens and json_object for providers without json_schema', async () => {
    let body: Record<string, unknown> = {}
    const fetchImpl = (async (_url: unknown, init?: RequestInit) => {
      body = JSON.parse(String(init?.body)) as Record<string, unknown>
      return chatResponse('{"ok":true}')
    }) as typeof fetch

    await requestModelAnalysis(
      {
        config: config({
          provider: 'custom',
          jsonMode: 'json_object',
          maxTokensParam: 'max_tokens',
          temperature: 0.2,
        }),
        image,
        userText: 'Analyze.',
      },
      fetchImpl,
    )

    expect(body.max_tokens).toBe(1400)
    expect(body.max_completion_tokens).toBeUndefined()
    expect(body.temperature).toBe(0.2)
    expect(body.response_format).toEqual({ type: 'json_object' })
  })
})

describe('AI client response parsing', () => {
  it('parses fenced JSON and JSON embedded in prose', async () => {
    const fenced = await requestModelAnalysis(
      { config: config(), image, userText: 'x' },
      (async () => chatResponse('```json\n{"value":1}\n```')) as typeof fetch,
    )
    expect(fenced).toEqual({ value: 1 })

    const prose = await requestModelAnalysis(
      { config: config(), image, userText: 'x' },
      (async () => chatResponse('Here is the result: {"value":2} thanks')) as typeof fetch,
    )
    expect(prose).toEqual({ value: 2 })
  })

  it('joins text content parts', async () => {
    const result = await requestModelAnalysis(
      { config: config(), image, userText: 'x' },
      (async () =>
        chatResponse([
          { type: 'text', text: '{"a":' },
          { type: 'text', text: '1}' },
        ])) as typeof fetch,
    )
    expect(result).toEqual({ a: 1 })
  })

  it('rejects refusals and unusable output', async () => {
    await expectApiError(
      requestModelAnalysis(
        { config: config(), image, userText: 'x' },
        (async () =>
          new Response(
            JSON.stringify({ choices: [{ message: { refusal: 'I cannot help.', content: null } }] }),
            { status: 200 },
          )) as typeof fetch,
      ),
      'invalid_model_output',
    )

    await expectApiError(
      requestModelAnalysis(
        { config: config(), image, userText: 'x' },
        (async () => chatResponse('this is not json')) as typeof fetch,
      ),
      'invalid_model_output',
    )

    await expectApiError(
      requestModelAnalysis(
        { config: config(), image, userText: 'x' },
        (async () => new Response('nope', { status: 200 })) as typeof fetch,
      ),
      'invalid_model_output',
    )
  })

  it('rejects oversized model output', async () => {
    await expectApiError(
      requestModelAnalysis(
        { config: config(), image, userText: 'x' },
        (async () => chatResponse('x'.repeat(200_001))) as typeof fetch,
      ),
      'invalid_model_output',
    )
  })
})

describe('AI client error mapping', () => {
  it('maps provider HTTP failures without leaking bodies', async () => {
    await expectApiError(
      requestModelAnalysis(
        { config: config(), image, userText: 'x' },
        (async () => new Response('secret details', { status: 401 })) as typeof fetch,
      ),
      'auth_failed',
    )

    const rateLimited = await expectApiError(
      requestModelAnalysis(
        { config: config(), image, userText: 'x' },
        (async () =>
          new Response('slow down', {
            status: 429,
            headers: { 'retry-after': '12' },
          })) as typeof fetch,
      ),
      'provider_rate_limit',
    )
    expect(rateLimited.retryable).toBe(true)
    expect(rateLimited.retryAfterMs).toBe(12_000)

    await expectApiError(
      requestModelAnalysis(
        { config: config(), image, userText: 'x' },
        (async () => new Response('bad request', { status: 400 })) as typeof fetch,
      ),
      'provider_rejected',
    )

    await expectApiError(
      requestModelAnalysis(
        { config: config(), image, userText: 'x' },
        (async () => new Response('server error', { status: 500 })) as typeof fetch,
      ),
      'provider_error',
    )
  })

  it('maps network failures and timeouts', async () => {
    await expectApiError(
      requestModelAnalysis(
        { config: config(), image, userText: 'x' },
        (async () => {
          throw new TypeError('fetch failed')
        }) as typeof fetch,
      ),
      'provider_unreachable',
    )

    await expectApiError(
      requestModelAnalysis(
        { config: config(), image, userText: 'x' },
        (async () => {
          throw new DOMException('The operation timed out.', 'TimeoutError')
        }) as typeof fetch,
      ),
      'timeout',
    )
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import type { AiConfig } from './ai-config.server'
import { resetCapabilityCache, verifyModelCapabilities } from './capabilities.server'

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

function modelsResponse(models: unknown[], status = 200): Response {
  return new Response(JSON.stringify({ data: models }), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

const fetchModels = (models: unknown[], status = 200) =>
  (async () => modelsResponse(models, status)) as typeof fetch

beforeEach(() => {
  resetCapabilityCache()
})

describe('capability verification', () => {
  it('reports missing configuration without probing the network', async () => {
    let called = false
    const report = await verifyModelCapabilities(
      config({ configured: false, missing: ['VERITY_AI_API_KEY'], apiKey: '' }),
      (async () => {
        called = true
        return modelsResponse([])
      }) as typeof fetch,
      undefined,
      { useCache: false },
    )

    expect(called).toBe(false)
    expect(report.state).toBe('not_configured')
    expect(report.usable).toBe(false)
    expect(report.message).toContain('VERITY_AI_API_KEY')
  })

  it('verifies allowlisted OpenAI vision models that are listed by the provider', async () => {
    const report = await verifyModelCapabilities(
      config(),
      fetchModels([{ id: 'gpt-4.1-mini' }]),
      undefined,
      { useCache: false },
    )

    expect(report).toMatchObject({
      state: 'verified',
      usable: true,
      supports_images: true,
      supports_structured_output: true,
    })
  })

  it('rejects a model the API key cannot see', async () => {
    const report = await verifyModelCapabilities(
      config({ model: 'gpt-4.1-mini' }),
      fetchModels([{ id: 'gpt-4o' }]),
      undefined,
      { useCache: false },
    )

    expect(report.usable).toBe(false)
    expect(report.state).toBe('unsupported')
  })

  it('rejects known non-vision legacy models', async () => {
    const report = await verifyModelCapabilities(
      config({ model: 'gpt-4-turbo' }),
      fetchModels([{ id: 'gpt-4-turbo' }]),
      undefined,
      { useCache: false },
    )

    expect(report.usable).toBe(false)
    expect(report.state).toBe('unsupported')
    expect(report.supports_structured_output).toBe(false)
  })

  it('reports auth failures from the models probe', async () => {
    const report = await verifyModelCapabilities(
      config(),
      fetchModels([], 401),
      undefined,
      { useCache: false },
    )

    expect(report.state).toBe('auth_failed')
    expect(report.usable).toBe(false)
  })

  it('requires both image input and structured output from OpenRouter metadata', async () => {
    const compatible = await verifyModelCapabilities(
      config({ provider: 'openrouter', model: 'vendor/vision-model' }),
      fetchModels([
        {
          id: 'vendor/vision-model',
          architecture: { input_modalities: ['text', 'image'] },
          supported_parameters: ['response_format', 'temperature'],
        },
      ]),
      undefined,
      { useCache: false },
    )
    expect(compatible.state).toBe('verified')

    const noImages = await verifyModelCapabilities(
      config({ provider: 'openrouter', model: 'vendor/text-model' }),
      fetchModels([
        {
          id: 'vendor/text-model',
          architecture: { input_modalities: ['text'] },
          supported_parameters: ['response_format'],
        },
      ]),
      undefined,
      { useCache: false },
    )
    expect(noImages.state).toBe('unsupported')
    expect(noImages.supports_images).toBe(false)

    const noStructured = await verifyModelCapabilities(
      config({ provider: 'openrouter', model: 'vendor/loose-model' }),
      fetchModels([
        {
          id: 'vendor/loose-model',
          architecture: { input_modalities: ['text', 'image'] },
          supported_parameters: [],
        },
      ]),
      undefined,
      { useCache: false },
    )
    expect(noStructured.state).toBe('unsupported')
    expect(noStructured.supports_structured_output).toBe(false)
  })

  it('treats custom providers as unverified unless the override is explicit', async () => {
    const strict = await verifyModelCapabilities(
      config({ provider: 'custom', model: 'my-model' }),
      fetchModels([{ id: 'my-model' }]),
      undefined,
      { useCache: false },
    )
    expect(strict.state).toBe('unverified')
    expect(strict.usable).toBe(false)

    const override = await verifyModelCapabilities(
      config({ provider: 'custom', model: 'my-model', allowUnverifiedCapabilities: true }),
      fetchModels([{ id: 'my-model' }]),
      undefined,
      { useCache: false },
    )
    expect(override.state).toBe('unverified')
    expect(override.usable).toBe(true)
  })

  it('rejects a custom model missing from the provider list', async () => {
    const report = await verifyModelCapabilities(
      config({ provider: 'custom', model: 'my-model', allowUnverifiedCapabilities: true }),
      fetchModels([{ id: 'other-model' }]),
      undefined,
      { useCache: false },
    )
    expect(report.state).toBe('unsupported')
    expect(report.usable).toBe(false)
  })
})

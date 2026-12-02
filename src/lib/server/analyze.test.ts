import { describe, expect, it } from 'vitest'
import { ApiError } from './api-error'
import { analyzeUpload, hasStrongAiMetadata } from './analyze.server'
import { parseImageMetadata } from './metadata/parse-metadata.server'
import {
  createJpegBase,
  trainedAlgorithmicXmp,
  withJpegXmp,
} from '../../test-utils/images'

const ENV: NodeJS.ProcessEnv = {
  VERITY_AI_PROVIDER: 'openai',
  VERITY_AI_MODEL: 'gpt-4.1-mini',
  VERITY_AI_API_KEY: 'test-key',
  VERITY_AI_BASE_URL: 'http://localhost:9999/v1',
}

function modelResult(overrides: Record<string, unknown> = {}) {
  return {
    ai_probability: 20,
    confidence: 'medium',
    summary: 'Most visible details are consistent with a real photograph.',
    likely_source: 'Probably a camera photograph, though editing cannot be ruled out.',
    content_type: 'photograph',
    ai_indicators: [],
    authenticity_indicators: [
      { title: 'Consistent lighting', detail: 'Shadow direction matches the light source.' },
    ],
    ...overrides,
  }
}

function providerFetch(payload: unknown, models = [{ id: 'gpt-4.1-mini' }]) {
  return (async (url: string | URL | Request) => {
    const target = String(url)
    if (target.endsWith('/models')) {
      return Response.json({ data: models })
    }
    return Response.json({
      choices: [{ message: { content: JSON.stringify(payload) } }],
    })
  }) as typeof fetch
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

describe('analyzeUpload service', () => {
  it('fails clearly when the server has no AI configuration', async () => {
    await expectApiError(
      analyzeUpload(
        { originalBytes: await createJpegBase() },
        { env: {}, fetchImpl: providerFetch(modelResult()) },
      ),
      'not_configured',
    )
  })

  it('returns a validated analysis from a mocked provider', async () => {
    const originalBytes = await createJpegBase(800, 600)
    let clock = 10_000
    const result = await analyzeUpload(
      { originalBytes },
      {
        env: ENV,
        fetchImpl: providerFetch(modelResult({ ai_probability: 24 })),
        now: () => (clock += 1_250),
      },
    )

    expect(result.analysis.ai_probability).toBe(24)
    expect(result.analysis.verdict).toBe('likely_real')
    expect(result.analysis.score_floor_applied).toBe(false)
    expect(result.analysis.content_type).toBe('photograph')
    expect(result.image).toMatchObject({
      format: 'jpeg',
      width: 800,
      height: 600,
      prepared_by: 'server',
      downscaled: false,
    })
    expect(result.provider).toEqual({ name: 'OpenAI', model: 'gpt-4.1-mini' })
    expect(result.timing_ms).toBe(1_250)
    expect(result.metadata.generator_markers).toEqual([])
  })

  it('applies the 95% floor when the original file has strong AI metadata', async () => {
    const originalBytes = withJpegXmp(await createJpegBase(), trainedAlgorithmicXmp())
    const result = await analyzeUpload(
      { originalBytes },
      { env: ENV, fetchImpl: providerFetch(modelResult({ ai_probability: 12 })) },
    )

    expect(result.analysis.ai_probability).toBe(95)
    expect(result.analysis.verdict).toBe('ai_generated')
    expect(result.analysis.score_floor_applied).toBe(true)
    expect(result.analysis.summary).toContain('95% minimum')
    expect(result.analysis.summary).toContain('forged')
    expect(result.metadata.generator_markers.some((marker) => marker.strong)).toBe(true)
  })

  it('does not raise a score that is already at or above 95', async () => {
    const originalBytes = withJpegXmp(await createJpegBase(), trainedAlgorithmicXmp())
    const result = await analyzeUpload(
      { originalBytes },
      { env: ENV, fetchImpl: providerFetch(modelResult({ ai_probability: 97 })) },
    )

    expect(result.analysis.ai_probability).toBe(97)
    expect(result.analysis.score_floor_applied).toBe(false)
  })

  it('clamps an out-of-range score before computing the verdict', async () => {
    const result = await analyzeUpload(
      { originalBytes: await createJpegBase() },
      { env: ENV, fetchImpl: providerFetch(modelResult({ ai_probability: 150 })) },
    )

    expect(result.analysis.ai_probability).toBe(100)
    expect(result.analysis.verdict).toBe('ai_generated')
  })

  it('accepts a browser-prepared image and records that it was used', async () => {
    const originalBytes = await createJpegBase(1200, 900)
    const preparedBytes = await createJpegBase(640, 480)
    const result = await analyzeUpload(
      { originalBytes, preparedBytes },
      { env: ENV, fetchImpl: providerFetch(modelResult()) },
    )

    expect(result.image.prepared_by).toBe('browser')
    expect(result.image.prepared_width).toBe(640)
    expect(result.image.downscaled).toBe(true)
  })

  it('rejects an invalid model payload', async () => {
    const error = await expectApiError(
      analyzeUpload(
        { originalBytes: await createJpegBase() },
        {
          env: ENV,
          fetchImpl: (async (url: string | URL | Request) => {
            if (String(url).endsWith('/models')) return Response.json({ data: [{ id: 'gpt-4.1-mini' }] })
            return Response.json({ choices: [{ message: { content: '{"nope":true}' } }] })
          }) as typeof fetch,
        },
      ),
      'invalid_model_output',
    )
    expect(error.retryable).toBe(true)
  })

  it('rejects unsupported image bytes before calling the provider', async () => {
    let providerCalls = 0
    const fetchImpl = (async () => {
      providerCalls += 1
      return Response.json({ data: [{ id: 'gpt-4.1-mini' }] })
    }) as typeof fetch

    await expectApiError(
      analyzeUpload(
        { originalBytes: new TextEncoder().encode('not an image') },
        { env: ENV, fetchImpl },
      ),
      'invalid_file',
    )
    expect(providerCalls).toBe(0)
  })

  it('reports the strong metadata helper consistently', async () => {
    const plain = await createJpegBase()
    const metadata = parseImageMetadata(plain, {
      format: 'jpeg',
      width: 80,
      height: 60,
      bytes: plain.length,
      animated: false,
      frames: null,
    })
    expect(hasStrongAiMetadata(metadata)).toBe(false)
  })
})

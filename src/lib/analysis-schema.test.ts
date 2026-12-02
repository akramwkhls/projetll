import { describe, expect, it } from 'vitest'
import {
  analysisErrorSchema,
  analysisResponseSchema,
  analysisResultSchema,
  type AnalysisResponse,
  type AnalysisResult,
} from './analysis-schema'

const BASE_RESULT = {
  ai_probability: 62,
  confidence: 'medium',
  summary: 'The image shows mixed evidence, with some texture inconsistencies.',
  likely_source: 'Possibly a generated portrait, but editing cannot be ruled out.',
  content_type: 'photograph',
  ai_indicators: [
    {
      title: 'Uneven hair strands',
      detail: 'Several strands merge near the left ear.',
      area: 'Left side of the head',
      severity: 'medium',
    },
  ],
  authenticity_indicators: [
    { title: 'Consistent shadows', detail: 'Cast shadows align with the light source.' },
  ],
} satisfies AnalysisResult

function validResult(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...BASE_RESULT, ...overrides }
}

function validResponse(): AnalysisResponse {
  return {
    analysis: {
      ...BASE_RESULT,
      verdict: 'likely_ai',
      score_floor_applied: false,
    },
    metadata: {
      format: 'jpeg',
      width: 800,
      height: 600,
      bytes: 54321,
      animated: false,
      frames: null,
      has_camera_exif: true,
      gps_present: false,
      camera: {
        make: 'Canon',
        model: 'EOS R6',
        lens: null,
        iso: 200,
        exposure: '1/250 s',
        aperture: 'f/4',
        focal_length: '50 mm',
      },
      software: 'Adobe Lightroom 14.0',
      capture_date: '2025-01-02 09:30:00',
      generator_markers: [],
      content_credentials: {
        status: 'none_detected',
        standard: null,
        generator_hint: null,
        verified: false,
      },
    },
    image: {
      format: 'jpeg',
      width: 800,
      height: 600,
      animated: false,
      frames: null,
      original_bytes: 54321,
      prepared_bytes: 12345,
      prepared_width: 800,
      prepared_height: 600,
      downscaled: false,
      prepared_by: 'browser',
    },
    provider: { name: 'OpenAI', model: 'gpt-4.1-mini' },
    timing_ms: 3210,
  }
}

describe('model result validation', () => {
  it('accepts a well-formed result and allows empty evidence arrays', () => {
    const parsed = analysisResultSchema.safeParse(
      validResult({ ai_indicators: [], authenticity_indicators: [] }),
    )
    expect(parsed.success).toBe(true)
  })

  it('clamps probability into 0–100 and rounds it', () => {
    expect(analysisResultSchema.parse(validResult({ ai_probability: 150 })).ai_probability).toBe(100)
    expect(analysisResultSchema.parse(validResult({ ai_probability: -20 })).ai_probability).toBe(0)
    expect(analysisResultSchema.parse(validResult({ ai_probability: 72.6 })).ai_probability).toBe(73)
  })

  it('rejects non-finite probabilities and wrong types', () => {
    expect(analysisResultSchema.safeParse(validResult({ ai_probability: Number.NaN })).success).toBe(false)
    expect(
      analysisResultSchema.safeParse(validResult({ ai_probability: Number.POSITIVE_INFINITY })).success,
    ).toBe(false)
    expect(analysisResultSchema.safeParse(validResult({ ai_probability: '80' })).success).toBe(false)
  })

  it('rejects missing, unknown, and malformed fields', () => {
    expect(analysisResultSchema.safeParse(validResult({ confidence: 'certain' })).success).toBe(false)
    expect(analysisResultSchema.safeParse(validResult({ extra: 'nope' })).success).toBe(false)
    expect(analysisResultSchema.safeParse(validResult({ content_type: 'painting' })).success).toBe(false)
    expect(
      analysisResultSchema.safeParse(
        validResult({
          ai_indicators: [
            { title: 'No detail', area: 'Corner', severity: 'low' },
          ],
        }),
      ).success,
    ).toBe(false)
  })

  it('enforces text and array limits', () => {
    expect(analysisResultSchema.safeParse(validResult({ summary: 'x'.repeat(601) })).success).toBe(false)
    expect(
      analysisResultSchema.safeParse(
        validResult({
          ai_indicators: Array.from({ length: 7 }, (_, index) => ({
            title: `Indicator ${index}`,
            detail: 'Detail',
            area: 'Area',
            severity: 'low',
          })),
        }),
      ).success,
    ).toBe(false)
  })

  it('rejects blank text after normalization', () => {
    expect(analysisResultSchema.safeParse(validResult({ summary: '   \n\t  ' })).success).toBe(false)
  })

  it('strips control characters and collapses whitespace', () => {
    const parsed = analysisResultSchema.parse(
      validResult({ summary: '  Evidence\u0000  is\tmixed.  ' }),
    )
    expect(parsed.summary).toBe('Evidence is mixed.')
  })
})

describe('full analysis response validation', () => {
  it('accepts a complete response', () => {
    expect(analysisResponseSchema.safeParse(validResponse()).success).toBe(true)
  })

  it('rejects invalid verdicts and impossible counts', () => {
    const wrongVerdict = validResponse()
    // @ts-expect-error deliberately invalid for runtime validation
    wrongVerdict.analysis.verdict = 'probably_ai'
    expect(analysisResponseSchema.safeParse(wrongVerdict).success).toBe(false)

    const negative = validResponse()
    negative.timing_ms = -1
    expect(analysisResponseSchema.safeParse(negative).success).toBe(false)
  })

  it('requires unverified content credentials and a provider name', () => {
    const forged = validResponse()
    // @ts-expect-error signature verification is not implemented
    forged.metadata.content_credentials.verified = true
    expect(analysisResponseSchema.safeParse(forged).success).toBe(false)

    const provider = validResponse()
    provider.provider.name = ''
    expect(analysisResponseSchema.safeParse(provider).success).toBe(false)
  })
})

describe('error body validation', () => {
  it('accepts a retryable error with a wait hint', () => {
    expect(
      analysisErrorSchema.safeParse({
        error: {
          code: 'rate_limited',
          message: 'Too many requests.',
          retryable: true,
          retry_after_ms: 5000,
        },
      }).success,
    ).toBe(true)
  })

  it('rejects unknown codes and negative wait hints', () => {
    expect(
      analysisErrorSchema.safeParse({
        error: { code: 'made_up', message: 'Nope', retryable: false },
      }).success,
    ).toBe(false)
    expect(
      analysisErrorSchema.safeParse({
        error: { code: 'busy', message: 'Try later.', retryable: true, retry_after_ms: -1 },
      }).success,
    ).toBe(false)
  })
})

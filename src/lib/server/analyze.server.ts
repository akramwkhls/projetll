import type { AnalysisResponse, ImageMetadata } from '../analysis-schema'
import { analysisResponseSchema, analysisResultSchema } from '../analysis-schema'
import { applyAiMetadataFloor, computeVerdict } from '../verdict'
import { ApiError } from './api-error'
import { readAiConfig, type AiConfig } from './ai-config.server'
import { verifyModelCapabilities } from './capabilities.server'
import { requestModelAnalysis } from './ai-client.server'
import { buildUserMessage, type AiImageContext } from './prompt.server'
import {
  normalizeForAi,
  validateOriginalImage,
  validatePreparedImage,
  wasDownscaled,
  type PreparedImage,
} from './image-validation.server'
import { parseImageMetadata } from './metadata/parse-metadata.server'

export interface AnalyzeUploadInput {
  originalBytes: Uint8Array
  preparedBytes?: Uint8Array | null
  signal?: AbortSignal
}

export interface AnalyzerDeps {
  env?: NodeJS.ProcessEnv
  fetchImpl?: typeof fetch
  now?: () => number
}

export async function analyzeUpload(
  input: AnalyzeUploadInput,
  deps: AnalyzerDeps = {},
): Promise<AnalysisResponse> {
  const started = (deps.now ?? Date.now)()
  const config = readAiConfig(deps.env ?? process.env)

  if (!config.configured) {
    throw new ApiError(
      'not_configured',
      'The analysis service is not configured. Set VERITY_AI_API_KEY, VERITY_AI_MODEL, and VERITY_AI_PROVIDER in the server environment. See .env.example.',
    )
  }

  const original = await validateOriginalImage(input.originalBytes)
  const metadata = parseImageMetadata(input.originalBytes, {
    format: original.format,
    width: original.width,
    height: original.height,
    bytes: original.bytes,
    animated: original.animated,
    frames: original.frames,
  })

  const prepared = await prepareUploadedImage(input.preparedBytes, input.originalBytes)
  const downscaled = wasDownscaled(original, prepared)

  const capabilities = await verifyModelCapabilities(
    config,
    deps.fetchImpl ?? fetch,
    input.signal,
  )
  if (!capabilities.usable) {
    throw capabilityError(capabilities)
  }

  const userText = buildUserMessage({
    format: original.format,
    width: original.width,
    height: original.height,
    animated: original.animated,
    analyzedFrame: original.animated ? 'first_frame_only' : 'single_frame',
    originalBytes: original.bytes,
    downscaled,
    metadata,
  })

  const raw = await requestModelAnalysis(
    {
      config,
      image: { buffer: prepared.buffer, format: prepared.format },
      userText,
      signal: input.signal,
    },
    deps.fetchImpl ?? fetch,
  )

  const parsed = analysisResultSchema.safeParse(raw)
  if (!parsed.success) {
    throw new ApiError(
      'invalid_model_output',
      'The AI returned an analysis that did not match the required structure. Retry, or choose a model with structured-output support.',
      { retryable: true },
    )
  }

  const result = parsed.data
  const hasStrongMetadata = metadata.generator_markers.some((marker) => marker.strong)
  const floor = applyAiMetadataFloor(result.ai_probability, hasStrongMetadata)
  const summary = floor.raised
    ? appendFloorNote(result.summary)
    : result.summary

  const response: AnalysisResponse = {
    analysis: {
      ai_probability: floor.score,
      confidence: result.confidence,
      verdict: computeVerdict(floor.score).key,
      summary,
      likely_source: result.likely_source,
      content_type: result.content_type,
      ai_indicators: result.ai_indicators,
      authenticity_indicators: result.authenticity_indicators,
      score_floor_applied: floor.raised,
    },
    metadata,
    image: {
      format: original.format,
      width: original.width,
      height: original.height,
      animated: original.animated,
      frames: original.frames,
      original_bytes: original.bytes,
      prepared_bytes: prepared.bytes,
      prepared_width: prepared.width,
      prepared_height: prepared.height,
      downscaled,
      prepared_by: prepared.preparedBy,
    },
    provider: {
      name: config.providerLabel,
      model: config.model,
    },
    timing_ms: Math.max(0, Math.round((deps.now ?? Date.now)() - started)),
  }

  const validated = analysisResponseSchema.safeParse(response)
  if (!validated.success) {
    throw new ApiError('internal_error', 'The analysis result could not be validated.')
  }
  return validated.data
}

async function prepareUploadedImage(
  preparedBytes: Uint8Array | null | undefined,
  originalBytes: Uint8Array,
): Promise<PreparedImage> {
  if (preparedBytes && preparedBytes.length > 0) {
    try {
      return await validatePreparedImage(preparedBytes)
    } catch {
      // A corrupt browser-prepared payload should not block analysis; derive it server-side instead.
    }
  }
  return normalizeForAi(originalBytes)
}

function appendFloorNote(summary: string): string {
  const note =
    'The original file contains embedded AI-generator metadata, so the server applied a 95% minimum score. Such metadata can be altered or forged.'
  const max = 640
  if (summary.length + 1 + note.length <= max) {
    return `${summary} ${note}`
  }
  const available = Math.max(1, max - note.length - 2)
  return `${summary.slice(0, available).trimEnd()}… ${note}`
}

function capabilityError(capabilities: {
  state: string
  message: string
}): ApiError {
  switch (capabilities.state) {
    case 'auth_failed':
      return new ApiError('auth_failed', capabilities.message)
    case 'not_configured':
      return new ApiError('not_configured', capabilities.message)
    case 'unsupported':
      return new ApiError('unsupported_model', capabilities.message)
    default:
      return new ApiError('unsupported_model', capabilities.message)
  }
}

export function hasStrongAiMetadata(metadata: ImageMetadata): boolean {
  return metadata.generator_markers.some((marker) => marker.strong)
}

export type { AiConfig, AiImageContext }

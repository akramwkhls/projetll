import { z } from 'zod'
import { MAX_ORIGINAL_BYTES, MAX_PREPARED_BYTES, MAX_IMAGE_SIDE } from './image-format'
import { stripControlCharacters } from './text'
import { clampScore } from './verdict'

function singleLine(value: string): string {
  return stripControlCharacters(value).replace(/\s+/g, ' ').trim()
}

function requiredText(max: number) {
  return z
    .string()
    .transform(singleLine)
    .pipe(z.string().min(1).max(max))
}

function optionalText(max: number) {
  return z
    .string()
    .transform(singleLine)
    .pipe(z.string().min(1).max(max))
    .nullable()
}

export const confidenceSchema = z.enum(['low', 'medium', 'high'])
export type Confidence = z.infer<typeof confidenceSchema>

export const severitySchema = z.enum(['low', 'medium', 'high'])
export type Severity = z.infer<typeof severitySchema>

export const contentTypeSchema = z.enum([
  'photograph',
  'illustration',
  'screenshot',
  'meme',
  '3d_render',
  'mixed_or_unclear',
])
export type ContentType = z.infer<typeof contentTypeSchema>

export const verdictKeySchema = z.enum([
  'ai_generated',
  'likely_ai',
  'inconclusive',
  'likely_real',
  'real_photo',
])
export type VerdictKeyValue = z.infer<typeof verdictKeySchema>

export const aiIndicatorSchema = z.strictObject({
  title: requiredText(80),
  detail: requiredText(400),
  area: requiredText(80),
  severity: severitySchema,
})
export type AiIndicator = z.infer<typeof aiIndicatorSchema>

export const authenticityIndicatorSchema = z.strictObject({
  title: requiredText(80),
  detail: requiredText(300),
})
export type AuthenticityIndicator = z.infer<typeof authenticityIndicatorSchema>

export const analysisResultSchema = z.strictObject({
  ai_probability: z
    .number()
    .finite()
    .transform((value) => clampScore(value)),
  confidence: confidenceSchema,
  summary: requiredText(600),
  likely_source: requiredText(280),
  content_type: contentTypeSchema,
  ai_indicators: z.array(aiIndicatorSchema).max(6),
  authenticity_indicators: z.array(authenticityIndicatorSchema).max(6),
})
export type AnalysisResult = z.infer<typeof analysisResultSchema>

export const imageFormatSchema = z.enum(['jpeg', 'png', 'webp', 'gif'])

export const generatorMarkerSchema = z.strictObject({
  source: requiredText(48),
  value: requiredText(160),
  strong: z.boolean(),
})
export type GeneratorMarker = z.infer<typeof generatorMarkerSchema>

export const contentCredentialsSchema = z.strictObject({
  status: z.enum(['none_detected', 'marker_present_unverified']),
  standard: optionalText(40),
  generator_hint: optionalText(80),
  verified: z.literal(false),
})
export type ContentCredentials = z.infer<typeof contentCredentialsSchema>

export const cameraMetadataSchema = z
  .strictObject({
    make: optionalText(80),
    model: optionalText(80),
    lens: optionalText(80),
    iso: z.number().int().positive().max(10_000_000).nullable(),
    exposure: optionalText(40),
    aperture: optionalText(20),
    focal_length: optionalText(30),
  })
  .nullable()
export type CameraMetadata = z.infer<typeof cameraMetadataSchema>

export const imageMetadataSchema = z.strictObject({
  format: imageFormatSchema,
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  bytes: z.number().int().nonnegative(),
  animated: z.boolean(),
  frames: z.number().int().positive().nullable(),
  has_camera_exif: z.boolean(),
  gps_present: z.boolean(),
  camera: cameraMetadataSchema,
  software: optionalText(120),
  capture_date: optionalText(64),
  generator_markers: z.array(generatorMarkerSchema).max(8),
  content_credentials: contentCredentialsSchema,
})
export type ImageMetadata = z.infer<typeof imageMetadataSchema>

export const analyzedImageSchema = z.strictObject({
  format: imageFormatSchema,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  animated: z.boolean(),
  frames: z.number().int().positive().nullable(),
  original_bytes: z.number().int().positive(),
  prepared_bytes: z.number().int().positive(),
  prepared_width: z.number().int().positive(),
  prepared_height: z.number().int().positive(),
  downscaled: z.boolean(),
  prepared_by: z.enum(['browser', 'server']),
})
export type AnalyzedImage = z.infer<typeof analyzedImageSchema>

export const analysisResponseSchema = z.strictObject({
  analysis: z.strictObject({
    ai_probability: z.number().int().min(0).max(100),
    confidence: confidenceSchema,
    verdict: verdictKeySchema,
    summary: requiredText(640),
    likely_source: requiredText(280),
    content_type: contentTypeSchema,
    ai_indicators: z.array(aiIndicatorSchema).max(6),
    authenticity_indicators: z.array(authenticityIndicatorSchema).max(6),
    score_floor_applied: z.boolean(),
  }),
  metadata: imageMetadataSchema,
  image: analyzedImageSchema,
  provider: z.strictObject({
    name: requiredText(40),
    model: requiredText(160),
  }),
  timing_ms: z.number().int().nonnegative(),
})
export type AnalysisResponse = z.infer<typeof analysisResponseSchema>

export const analysisErrorCodeSchema = z.enum([
  'invalid_request',
  'invalid_file',
  'unreadable_image',
  'file_too_large',
  'not_configured',
  'unsupported_model',
  'auth_failed',
  'rate_limited',
  'busy',
  'cross_origin_blocked',
  'provider_rate_limit',
  'provider_rejected',
  'provider_unreachable',
  'provider_error',
  'timeout',
  'invalid_model_output',
  'internal_error',
])
export type AnalysisErrorCode = z.infer<typeof analysisErrorCodeSchema>

export const analysisErrorSchema = z.strictObject({
  error: z.strictObject({
    code: analysisErrorCodeSchema,
    message: requiredText(400),
    retryable: z.boolean(),
    retry_after_ms: z.number().int().nonnegative().optional(),
  }),
})
export type AnalysisErrorBody = z.infer<typeof analysisErrorSchema>

export const publicConfigSchema = z.strictObject({
  configured: z.boolean(),
  provider: z.enum(['openai', 'openrouter', 'custom']).nullable(),
  model: z.string().max(160).nullable(),
  missing: z.array(z.string().max(60)).max(8),
  capability: z.strictObject({
    state: z.enum(['verified', 'unverified', 'unsupported', 'not_configured', 'auth_failed']),
    usable: z.boolean(),
    message: z.string().max(400),
    supports_images: z.boolean().nullable(),
    supports_structured_output: z.boolean().nullable(),
  }),
  limits: z.strictObject({
    max_upload_bytes: z.number().int().positive(),
    max_prepared_bytes: z.number().int().positive(),
    max_image_side: z.number().int().positive(),
    rate_limit_max: z.number().int().positive(),
    rate_limit_window_seconds: z.number().int().positive(),
  }),
})
export type PublicConfig = z.infer<typeof publicConfigSchema>

export { MAX_ORIGINAL_BYTES, MAX_PREPARED_BYTES, MAX_IMAGE_SIDE }

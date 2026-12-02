import type { PublicConfig } from '../analysis-schema'
import { MAX_IMAGE_SIDE, MAX_ORIGINAL_BYTES, MAX_PREPARED_BYTES } from '../image-format'
import { readAiConfig } from './ai-config.server'
import { verifyModelCapabilities } from './capabilities.server'

export async function getPublicConfig(
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<PublicConfig> {
  const config = readAiConfig(env)
  const capability = await verifyModelCapabilities(config, fetchImpl, signal)

  return {
    configured: config.configured,
    provider: config.configured ? config.provider : null,
    model: config.configured ? config.model.slice(0, 160) : null,
    missing: config.missing.slice(0, 8),
    capability: {
      state: capability.state,
      usable: capability.usable,
      message: capability.message.slice(0, 400),
      supports_images: capability.supports_images,
      supports_structured_output: capability.supports_structured_output,
    },
    limits: {
      max_upload_bytes: MAX_ORIGINAL_BYTES,
      max_prepared_bytes: MAX_PREPARED_BYTES,
      max_image_side: MAX_IMAGE_SIDE,
      rate_limit_max: config.rateLimitMax,
      rate_limit_window_seconds: Math.round(config.rateLimitWindowMs / 1000),
    },
  }
}

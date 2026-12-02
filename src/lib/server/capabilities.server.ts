import { createHash } from 'node:crypto'
import type { AiConfig } from './ai-config.server'

export type CapabilityState =
  | 'verified'
  | 'unverified'
  | 'unsupported'
  | 'not_configured'
  | 'auth_failed'

export interface CapabilityReport {
  state: CapabilityState
  usable: boolean
  message: string
  supports_images: boolean | null
  supports_structured_output: boolean | null
}

interface ModelsProbe {
  status: 'ok' | 'auth_failed' | 'unavailable' | 'not_found'
  ids: string[] | null
  models: unknown[] | null
}

const OPENAI_VISION_STRUCTURED = /^(gpt-4o|gpt-4\.1|gpt-5|chatgpt-4o|o1|o3|o4)/i
const OPENAI_KNOWN_NON_SUPPORTED = /^(gpt-3|gpt-4($|-)|gpt-4-turbo|gpt-4-vision|davinci|text-)/i

const CAPABILITY_TTL_MS = 5 * 60 * 1000
const capabilityCache = new Map<string, { report: CapabilityReport; expiresAt: number }>()

export function resetCapabilityCache(): void {
  capabilityCache.clear()
}

function cacheKey(config: AiConfig): string {
  const secretTag = createHash('sha256').update(config.apiKey).digest('hex').slice(0, 12)
  return [
    config.provider,
    config.baseUrl,
    config.model,
    config.jsonMode,
    secretTag,
  ].join('|')
}

function capabilitiesBase(
  supportsImages: boolean | null,
  supportsStructured: boolean | null,
  allowUnverified: boolean,
): Pick<CapabilityReport, 'supports_images' | 'supports_structured_output' | 'usable'> {
  const verified = supportsImages === true && supportsStructured === true
  const clearlyUnsupported = supportsImages === false || supportsStructured === false
  return {
    supports_images: supportsImages,
    supports_structured_output: supportsStructured,
    usable: verified || (!clearlyUnsupported && allowUnverified),
  }
}

function headersFor(config: AiConfig): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://verity.local'
    headers['X-Title'] = 'Verity'
  }
  return headers
}

async function probeModels(
  config: AiConfig,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<ModelsProbe> {
  const timeout = AbortSignal.timeout(8_000)
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout

  try {
    const response = await fetchImpl(`${config.baseUrl}/models`, {
      method: 'GET',
      headers: headersFor(config),
      signal: combined,
    })

    if (response.status === 401 || response.status === 403) {
      return { status: 'auth_failed', ids: null, models: null }
    }
    if (response.status === 404) {
      return { status: 'not_found', ids: null, models: null }
    }
    if (!response.ok) {
      return { status: 'unavailable', ids: null, models: null }
    }

    const body = (await response.json()) as unknown
    if (
      typeof body !== 'object' ||
      body === null ||
      !Array.isArray((body as { data?: unknown }).data)
    ) {
      return { status: 'ok', ids: null, models: null }
    }

    const models = (body as { data: unknown[] }).data
    const ids = models
      .map((entry) =>
        typeof entry === 'object' && entry !== null && typeof (entry as { id?: unknown }).id === 'string'
          ? (entry as { id: string }).id
          : null,
      )
      .filter((id): id is string => id !== null)

    return { status: 'ok', ids, models }
  } catch {
    return { status: 'unavailable', ids: null, models: null }
  }
}

function evaluateOpenAi(
  config: AiConfig,
  probe: ModelsProbe,
): CapabilityReport {
  if (probe.status === 'auth_failed') {
    return {
      state: 'auth_failed',
      usable: false,
      message: 'The provider rejected the configured API key. Check VERITY_AI_API_KEY.',
      supports_images: null,
      supports_structured_output: null,
    }
  }

  if (probe.ids && !probe.ids.includes(config.model)) {
    return {
      state: 'unsupported',
      usable: false,
      message: `The provider does not list "${config.model}" for this API key. Choose an available vision model.`,
      supports_images: null,
      supports_structured_output: null,
    }
  }

  if (OPENAI_KNOWN_NON_SUPPORTED.test(config.model)) {
    return {
      state: 'unsupported',
      usable: false,
      message: `"${config.model}" is not supported by Verity because it lacks image input and/or strict structured JSON output. Use a current multimodal model.`,
      supports_images: null,
      supports_structured_output: false,
    }
  }

  if (OPENAI_VISION_STRUCTURED.test(config.model)) {
    const base = capabilitiesBase(true, true, config.allowUnverifiedCapabilities)
    return {
      state: 'verified',
      ...base,
      message:
        probe.ids !== null
          ? 'Model is listed by the provider and matches the built-in vision + structured-output allowlist.'
          : 'Model matches the built-in vision + structured-output allowlist. The provider model list could not be checked.',
    }
  }

  const base = capabilitiesBase(null, null, config.allowUnverifiedCapabilities)
  return {
    state: 'unverified',
    ...base,
    message: config.allowUnverifiedCapabilities
      ? 'This model is not on the built-in allowlist. Capability checks are overridden by VERITY_AI_ALLOW_UNVERIFIED_CAPABILITIES; runtime output validation still applies.'
      : 'Verity cannot confirm this model accepts images and produces structured JSON. Use a supported model or explicitly set VERITY_AI_ALLOW_UNVERIFIED_CAPABILITIES=true.',
  }
}

function evaluateOpenRouter(
  config: AiConfig,
  probe: ModelsProbe,
): CapabilityReport {
  if (probe.status === 'auth_failed') {
    return {
      state: 'auth_failed',
      usable: false,
      message: 'OpenRouter rejected the configured API key. Check VERITY_AI_API_KEY.',
      supports_images: null,
      supports_structured_output: null,
    }
  }

  if (probe.status !== 'ok' || !probe.ids || !probe.models) {
    const base = capabilitiesBase(null, null, config.allowUnverifiedCapabilities)
    return {
      state: 'unverified',
      ...base,
      message: config.allowUnverifiedCapabilities
        ? 'OpenRouter model capabilities could not be checked. Analysis is allowed because capability overrides are enabled.'
        : 'OpenRouter model capabilities could not be checked. Retry, or explicitly set VERITY_AI_ALLOW_UNVERIFIED_CAPABILITIES=true.',
    }
  }

  const modelIndex = probe.ids.indexOf(config.model)
  if (modelIndex === -1) {
    return {
      state: 'unsupported',
      usable: false,
      message: `OpenRouter does not list "${config.model}". Choose an available model with image input and structured output.`,
      supports_images: null,
      supports_structured_output: null,
    }
  }

  const entry = probe.models[modelIndex]
  const record = typeof entry === 'object' && entry !== null ? (entry as Record<string, unknown>) : {}
  const architecture =
    typeof record.architecture === 'object' && record.architecture !== null
      ? (record.architecture as Record<string, unknown>)
      : {}
  const inputModalities = Array.isArray(architecture.input_modalities)
    ? architecture.input_modalities.filter((value): value is string => typeof value === 'string')
    : []
  const supportedParameters = Array.isArray(record.supported_parameters)
    ? record.supported_parameters.filter((value): value is string => typeof value === 'string')
    : []

  const supportsImages = inputModalities.includes('image')
  const supportsStructured =
    supportedParameters.includes('response_format') ||
    supportedParameters.includes('structured_outputs')

  if (!supportsImages) {
    return {
      state: 'unsupported',
      usable: false,
      message: `OpenRouter reports that "${config.model}" does not accept image input. Choose a vision model.`,
      supports_images: false,
      supports_structured_output: supportsStructured,
    }
  }

  if (!supportsStructured) {
    return {
      state: 'unsupported',
      usable: false,
      message: `OpenRouter reports that "${config.model}" does not support structured JSON output (response_format). Choose a compatible model.`,
      supports_images: true,
      supports_structured_output: false,
    }
  }

  return {
    state: 'verified',
    usable: true,
    message: 'OpenRouter reports image input and structured output support for this model.',
    supports_images: true,
    supports_structured_output: true,
  }
}

function evaluateCustom(config: AiConfig, probe: ModelsProbe): CapabilityReport {
  if (probe.status === 'auth_failed') {
    return {
      state: 'auth_failed',
      usable: false,
      message: 'The custom provider rejected the configured API key.',
      supports_images: null,
      supports_structured_output: null,
    }
  }

  if (probe.ids && !probe.ids.includes(config.model)) {
    return {
      state: 'unsupported',
      usable: false,
      message: `The custom provider does not list "${config.model}". Choose an available vision model.`,
      supports_images: null,
      supports_structured_output: null,
    }
  }

  const base = capabilitiesBase(null, null, config.allowUnverifiedCapabilities)
  return {
    state: 'unverified',
    ...base,
    message: config.allowUnverifiedCapabilities
      ? 'Custom providers cannot be capability-verified automatically. Analysis is allowed because overrides are enabled; strict runtime JSON validation still applies.'
      : 'Custom providers cannot be capability-verified automatically. Set VERITY_AI_ALLOW_UNVERIFIED_CAPABILITIES=true only after confirming the model accepts images and JSON schema output.',
  }
}

export async function verifyModelCapabilities(
  config: AiConfig,
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
  options: { useCache?: boolean } = {},
): Promise<CapabilityReport> {
  if (!config.configured) {
    const parts = ['Analysis is not configured.']
    if (config.missing.length > 0) {
      parts.push(`Missing server environment variable${config.missing.length === 1 ? '' : 's'}: ${config.missing.join(', ')}.`)
    }
    parts.push(...config.errors)
    parts.push('Add provider configuration to the server environment and restart.')
    return {
      state: 'not_configured',
      usable: false,
      message: parts.join(' ').slice(0, 400),
      supports_images: null,
      supports_structured_output: null,
    }
  }

  const key = cacheKey(config)
  const useCache = options.useCache ?? true
  if (useCache) {
    const cached = capabilityCache.get(key)
    if (cached && cached.expiresAt > Date.now()) {
      return cached.report
    }
  }

  const probe = await probeModels(config, fetchImpl, signal)
  let report: CapabilityReport

  switch (config.provider) {
    case 'openai':
      report = evaluateOpenAi(config, probe)
      break
    case 'openrouter':
      report = evaluateOpenRouter(config, probe)
      break
    case 'custom':
      report = evaluateCustom(config, probe)
      break
  }

  capabilityCache.set(key, { report, expiresAt: Date.now() + CAPABILITY_TTL_MS })
  return report
}

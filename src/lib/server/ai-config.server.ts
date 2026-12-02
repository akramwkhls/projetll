import { config as loadDotenv } from 'dotenv'

loadDotenv({ quiet: true })

export type ProviderId = 'openai' | 'openrouter' | 'custom'
export type JsonMode = 'json_schema' | 'json_object'

export const DEFAULT_MODELS: Record<ProviderId, string> = {
  openai: 'gpt-4.1-mini',
  openrouter: '',
  custom: '',
}

const DEFAULT_BASE_URLS: Record<ProviderId, string> = {
  openai: 'https://api.openai.com/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  custom: '',
}

const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: 'OpenAI',
  openrouter: 'OpenRouter',
  custom: 'Custom provider',
}

export const DEFAULT_RATE_LIMIT_MAX = 10
export const DEFAULT_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000
export const DEFAULT_MAX_CONCURRENT = 2
export const DEFAULT_TIMEOUT_MS = 120_000
export const DEFAULT_MAX_OUTPUT_TOKENS = 1400

export interface AiConfig {
  configured: boolean
  missing: string[]
  errors: string[]
  provider: ProviderId
  providerLabel: string
  baseUrl: string
  apiKey: string
  model: string
  timeoutMs: number
  maxOutputTokens: number
  maxTokensParam: 'max_completion_tokens' | 'max_tokens'
  jsonMode: JsonMode
  temperature: number | null
  allowUnverifiedCapabilities: boolean
  rateLimitMax: number
  rateLimitWindowMs: number
  maxConcurrent: number
}

function envText(env: NodeJS.ProcessEnv, key: string): string {
  return (env[key] ?? '').trim()
}

function envBool(env: NodeJS.ProcessEnv, key: string): boolean {
  const value = envText(env, key).toLowerCase()
  return value === 'true' || value === '1' || value === 'yes'
}

function envInt(
  env: NodeJS.ProcessEnv,
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const parsed = Number.parseInt(envText(env, key), 10)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

function isLocalHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1'
}

export function readAiConfig(env: NodeJS.ProcessEnv = process.env): AiConfig {
  const errors: string[] = []
  const missing: string[] = []

  const rawProvider = envText(env, 'VERITY_AI_PROVIDER').toLowerCase()
  let provider: ProviderId = 'openai'
  if (rawProvider === '') {
    provider = 'openai'
  } else if (rawProvider === 'openai' || rawProvider === 'openrouter' || rawProvider === 'custom') {
    provider = rawProvider
  } else {
    errors.push('VERITY_AI_PROVIDER must be one of: openai, openrouter, custom.')
  }

  const rawModel = envText(env, 'VERITY_AI_MODEL')
  const model = rawModel || DEFAULT_MODELS[provider]
  if (!model) missing.push('VERITY_AI_MODEL')
  if (model && !/^[\w./:@-]{1,160}$/.test(model)) {
    errors.push('VERITY_AI_MODEL contains unsupported characters.')
  }

  const apiKey = envText(env, 'VERITY_AI_API_KEY')
  const allowNoKey =
    provider === 'custom' && envBool(env, 'VERITY_AI_ALLOW_NO_KEY')
  if (!apiKey && !allowNoKey) missing.push('VERITY_AI_API_KEY')

  const baseUrlRaw = envText(env, 'VERITY_AI_BASE_URL') || DEFAULT_BASE_URLS[provider]
  let baseUrl = ''
  if (!baseUrlRaw) {
    if (provider === 'custom') missing.push('VERITY_AI_BASE_URL')
  } else {
    try {
      const parsed = new URL(baseUrlRaw)
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.push('VERITY_AI_BASE_URL must use http or https.')
      } else if (
        parsed.protocol === 'http:' &&
        !isLocalHostname(parsed.hostname) &&
        !envBool(env, 'VERITY_AI_ALLOW_HTTP')
      ) {
        errors.push('Plain HTTP is only allowed for localhost unless VERITY_AI_ALLOW_HTTP=true.')
      } else if (parsed.username || parsed.password) {
        errors.push('VERITY_AI_BASE_URL must not contain credentials.')
      } else {
        baseUrl = parsed.toString().replace(/\/+$/, '')
      }
    } catch {
      errors.push('VERITY_AI_BASE_URL is not a valid URL.')
    }
  }

  const jsonModeRaw = envText(env, 'VERITY_AI_JSON_MODE').toLowerCase()
  let jsonMode: JsonMode = 'json_schema'
  if (jsonModeRaw) {
    if (jsonModeRaw === 'json_schema' || jsonModeRaw === 'json_object') {
      jsonMode = jsonModeRaw
    } else {
      errors.push('VERITY_AI_JSON_MODE must be json_schema or json_object.')
    }
  }

  const temperatureRaw = envText(env, 'VERITY_AI_TEMPERATURE')
  let temperature: number | null = null
  if (temperatureRaw) {
    const parsed = Number.parseFloat(temperatureRaw)
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 2) {
      temperature = parsed
    } else {
      errors.push('VERITY_AI_TEMPERATURE must be a number between 0 and 2.')
    }
  }

  return {
    configured: missing.length === 0 && errors.length === 0,
    missing,
    errors,
    provider,
    providerLabel: PROVIDER_LABELS[provider],
    baseUrl,
    apiKey,
    model,
    timeoutMs: envInt(env, 'VERITY_AI_TIMEOUT_MS', DEFAULT_TIMEOUT_MS, 10_000, 180_000),
    maxOutputTokens: envInt(env, 'VERITY_AI_MAX_OUTPUT_TOKENS', DEFAULT_MAX_OUTPUT_TOKENS, 256, 4_000),
    maxTokensParam: provider === 'openai' ? 'max_completion_tokens' : 'max_tokens',
    jsonMode,
    temperature,
    allowUnverifiedCapabilities: envBool(env, 'VERITY_AI_ALLOW_UNVERIFIED_CAPABILITIES'),
    rateLimitMax: envInt(env, 'VERITY_RATE_LIMIT_MAX', DEFAULT_RATE_LIMIT_MAX, 1, 1000),
    rateLimitWindowMs: envInt(
      env,
      'VERITY_RATE_LIMIT_WINDOW_MS',
      DEFAULT_RATE_LIMIT_WINDOW_MS,
      30_000,
      24 * 60 * 60 * 1000,
    ),
    maxConcurrent: envInt(env, 'VERITY_MAX_CONCURRENT', DEFAULT_MAX_CONCURRENT, 1, 32),
  }
}

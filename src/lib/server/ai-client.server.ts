import { mimeTypeFor, type ImageFormat } from '../image-format'
import { ApiError } from './api-error'
import type { AiConfig } from './ai-config.server'
import { RESPONSE_SCHEMA, SYSTEM_PROMPT } from './prompt.server'

export interface ModelRequestInput {
  config: AiConfig
  image: { buffer: Buffer; format: ImageFormat }
  userText: string
  signal?: AbortSignal
}

interface ChatMessageContentPart {
  type?: unknown
  text?: unknown
}

export async function requestModelAnalysis(
  input: ModelRequestInput,
  fetchImpl: typeof fetch = fetch,
): Promise<unknown> {
  const { config } = input
  const dataUrl = `data:${mimeTypeFor(input.image.format)};base64,${input.image.buffer.toString('base64')}`

  const systemPrompt =
    config.jsonMode === 'json_object'
      ? `${SYSTEM_PROMPT}\n\nJSON JSON Schema (informative): ${JSON.stringify(RESPONSE_SCHEMA)}`
      : SYSTEM_PROMPT

  const body: Record<string, unknown> = {
    model: config.model,
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: [
          { type: 'text', text: input.userText },
          { type: 'image_url', image_url: { url: dataUrl, detail: 'high' } },
        ],
      },
    ],
    response_format:
      config.jsonMode === 'json_schema'
        ? {
            type: 'json_schema',
            json_schema: {
              name: 'verity_image_analysis',
              strict: true,
              schema: RESPONSE_SCHEMA,
            },
          }
        : { type: 'json_object' },
    [config.maxTokensParam]: config.maxOutputTokens,
  }
  if (config.temperature !== null) body.temperature = config.temperature

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    accept: 'application/json',
  }
  if (config.apiKey) headers.authorization = `Bearer ${config.apiKey}`
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://verity.local'
    headers['X-Title'] = 'Verity'
  }

  const timeout = AbortSignal.timeout(config.timeoutMs)
  const signal = input.signal ? AbortSignal.any([input.signal, timeout]) : timeout

  let response: Response
  try {
    response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      if (input.signal?.aborted) {
        throw new ApiError('provider_error', 'The analysis was cancelled.', { retryable: true })
      }
      throw new ApiError(
        'timeout',
        'The AI provider took too long to respond. Try again or use a faster model.',
        { retryable: true },
      )
    }
    throw new ApiError(
      'provider_unreachable',
      'The AI provider could not be reached from the server. Check network connectivity and the configured base URL.',
      { retryable: true },
    )
  }

  if (!response.ok) {
    await discardBody(response)
    switch (response.status) {
      case 401:
      case 403:
        throw new ApiError(
          'auth_failed',
          'The AI provider rejected the server credentials. Check the API key configuration.',
        )
      case 404:
        throw new ApiError(
          'unsupported_model',
          'The AI provider could not find the configured model. Check the model name and provider.',
        )
      case 429:
        throw new ApiError(
          'provider_rate_limit',
          'The AI provider is rate limiting requests. Wait briefly before trying again.',
          { retryable: true, retryAfterMs: parseRetryAfter(response.headers.get('retry-after')) },
        )
      case 400:
      case 413:
        throw new ApiError(
          'provider_rejected',
          'The provider rejected the analysis request. Verify that the model accepts image input and structured JSON output, and that the image is within provider limits.',
        )
      default:
        throw new ApiError(
          'provider_error',
          'The AI provider returned an error while analyzing the image. Try again later.',
          { retryable: true },
        )
    }
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new ApiError(
      'invalid_model_output',
      'The AI provider returned a response that was not valid JSON.',
      { retryable: true },
    )
  }

  const content = extractMessageContent(payload)
  if (content === null) {
    throw new ApiError(
      'invalid_model_output',
      'The AI provider returned no usable text. Retry, or choose a model with image and structured-output support.',
      { retryable: true },
    )
  }

  return parseJsonContent(content)
}

async function discardBody(response: Response): Promise<void> {
  try {
    await response.body?.cancel()
  } catch {
    // Ignore: the response body is intentionally discarded without reading it.
  }
}

function extractMessageContent(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) return null
  const choices = (payload as { choices?: unknown }).choices
  if (!Array.isArray(choices) || choices.length === 0) return null
  const first = choices[0]
  if (typeof first !== 'object' || first === null) return null
  const message = (first as { message?: unknown }).message
  if (typeof message !== 'object' || message === null) return null

  const refusal = (message as { refusal?: unknown }).refusal
  if (typeof refusal === 'string' && refusal.trim().length > 0) return null

  const content = (message as { content?: unknown }).content
  if (typeof content === 'string') return content.trim() || null

  if (Array.isArray(content)) {
    const parts = content
      .map((part: ChatMessageContentPart) =>
        typeof part === 'object' && part !== null && typeof part.text === 'string' ? part.text : '',
      )
      .filter(Boolean)
    const joined = parts.join('\n').trim()
    return joined || null
  }

  return null
}

function parseJsonContent(content: string): unknown {
  if (content.length > 200_000) {
    throw new ApiError('invalid_model_output', 'The AI response was unexpectedly large.', {
      retryable: true,
    })
  }

  const withoutFence = content
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()

  for (const candidate of [withoutFence, extractObjectSlice(withoutFence)]) {
    if (!candidate) continue
    try {
      return JSON.parse(candidate)
    } catch {
      // Try the next candidate.
    }
  }

  throw new ApiError(
    'invalid_model_output',
    'The AI response did not contain a valid JSON analysis. Retry, or use a model with structured-output support.',
    { retryable: true },
  )
}

function extractObjectSlice(value: string): string | null {
  const start = value.indexOf('{')
  const end = value.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  return value.slice(start, end + 1)
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined
  const seconds = Number.parseInt(value, 10)
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds, 3600) * 1000
  }
  const date = Date.parse(value)
  if (Number.isFinite(date)) {
    return Math.min(3600_000, Math.max(0, date - Date.now()))
  }
  return undefined
}

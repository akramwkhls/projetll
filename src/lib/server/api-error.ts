import type { AnalysisErrorCode } from '../analysis-schema'

const STATUS_BY_CODE: Record<AnalysisErrorCode, number> = {
  invalid_request: 400,
  invalid_file: 415,
  unreadable_image: 422,
  file_too_large: 413,
  not_configured: 503,
  unsupported_model: 503,
  auth_failed: 503,
  rate_limited: 429,
  busy: 503,
  cross_origin_blocked: 403,
  provider_rate_limit: 429,
  provider_rejected: 400,
  provider_unreachable: 502,
  provider_error: 502,
  timeout: 504,
  invalid_model_output: 502,
  internal_error: 500,
}

export class ApiError extends Error {
  readonly code: AnalysisErrorCode
  readonly status: number
  readonly retryable: boolean
  readonly retryAfterMs?: number

  constructor(
    code: AnalysisErrorCode,
    message: string,
    options: { retryable?: boolean; retryAfterMs?: number } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = STATUS_BY_CODE[code]
    this.retryable = options.retryable ?? false
    this.retryAfterMs = options.retryAfterMs
  }
}

export function jsonError(error: ApiError): Response {
  const headers: Record<string, string> = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  }
  if (error.retryAfterMs !== undefined) {
    headers['retry-after'] = String(Math.max(1, Math.ceil(error.retryAfterMs / 1000)))
  }
  return new Response(
    JSON.stringify({
      error: {
        code: error.code,
        message: error.message,
        retryable: error.retryable,
        ...(error.retryAfterMs !== undefined ? { retry_after_ms: error.retryAfterMs } : {}),
      },
    }),
    { status: error.status, headers },
  )
}

import {
  analysisErrorSchema,
  analysisResponseSchema,
  type AnalysisErrorCode,
  type AnalysisResponse,
} from '../analysis-schema'

export type ClientErrorCode =
  | AnalysisErrorCode
  | 'client_invalid'
  | 'network_error'
  | 'invalid_response'

export interface ClientToolError {
  code: ClientErrorCode
  message: string
  retryable: boolean
  retryAfterMs?: number
}

export class AnalysisRequestError extends Error {
  readonly toolError: ClientToolError

  constructor(toolError: ClientToolError) {
    super(toolError.message)
    this.name = 'AnalysisRequestError'
    this.toolError = toolError
  }
}

export interface AnalyzeFiles {
  original: File
  prepared: Blob
}

export async function postAnalysis(
  files: AnalyzeFiles,
  signal: AbortSignal,
): Promise<AnalysisResponse> {
  const form = new FormData()
  form.append('original', files.original, files.original.name || 'image')
  form.append('prepared', files.prepared, 'prepared.jpg')

  let response: Response
  try {
    response = await fetch('/api/analyze', {
      method: 'POST',
      body: form,
      signal,
      headers: { accept: 'application/json' },
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new AnalysisRequestError({
      code: 'network_error',
      message: 'Could not reach the Verity server. Check your connection and try again.',
      retryable: true,
    })
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new AnalysisRequestError({
      code: 'invalid_response',
      message:
        response.status === 413
          ? 'The upload was too large for the server.'
          : 'The server returned an unreadable response. Try again.',
      retryable: response.status >= 500,
    })
  }

  if (!response.ok) {
    const parsedError = analysisErrorSchema.safeParse(body)
    if (parsedError.success) {
      const detail = parsedError.data.error
      throw new AnalysisRequestError({
        code: detail.code,
        message: withRetryHint(detail.message, detail.retry_after_ms),
        retryable: detail.retryable,
        retryAfterMs: detail.retry_after_ms,
      })
    }
    throw new AnalysisRequestError({
      code: 'network_error',
      message: `The server could not complete the analysis (HTTP ${response.status}). Try again.`,
      retryable: response.status >= 500,
    })
  }

  const parsed = analysisResponseSchema.safeParse(body)
  if (!parsed.success) {
    throw new AnalysisRequestError({
      code: 'invalid_response',
      message: 'The server returned an analysis that failed validation. Please try again.',
      retryable: true,
    })
  }

  return parsed.data
}

function withRetryHint(message: string, retryAfterMs?: number): string {
  if (retryAfterMs === undefined) return message
  const seconds = Math.max(1, Math.ceil(retryAfterMs / 1000))
  return `${message} Try again in about ${seconds} second${seconds === 1 ? '' : 's'}.`
}

import { MAX_ORIGINAL_BYTES, MAX_PREPARED_BYTES } from '../image-format'
import { analyzeUpload } from './analyze.server'
import { ApiError, jsonError } from './api-error'
import { readAiConfig } from './ai-config.server'
import {
  clientKeyFromRequest,
  getConcurrencyGate,
  getRateLimiter,
} from './rate-limit.server'

const MAX_BODY_BYTES = MAX_ORIGINAL_BYTES + MAX_PREPARED_BYTES + 1024 * 1024

const BASE_HEADERS: Record<string, string> = {
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
}

export async function handleAnalyzeRequest(request: Request): Promise<Response> {
  let remaining = 0
  let gate: ReturnType<typeof getConcurrencyGate> | null = null

  try {
    enforceSameOrigin(request)

    const config = readAiConfig(process.env)

    const contentLength = Number.parseInt(request.headers.get('content-length') ?? '', 10)
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      throw new ApiError('file_too_large', 'The upload is too large. Images must be 25 MB or smaller.')
    }

    const contentType = request.headers.get('content-type') ?? ''
    if (!contentType.toLowerCase().startsWith('multipart/form-data')) {
      throw new ApiError('invalid_request', 'Expected a multipart/form-data upload.')
    }

    const limiter = getRateLimiter(config.rateLimitMax, config.rateLimitWindowMs)
    const rate = limiter.check(clientKeyFromRequest(request))
    remaining = rate.remaining
    if (!rate.allowed) {
      throw new ApiError(
        'rate_limited',
        'Too many analysis requests from this client. Please wait before trying again.',
        { retryable: true, retryAfterMs: Math.max(1000, rate.retryAfterMs) },
      )
    }

    gate = getConcurrencyGate(config.maxConcurrent)
    if (!gate.tryAcquire()) {
      throw new ApiError(
        'busy',
        'Verity is handling several analyses right now. Try again in a moment.',
        { retryable: true, retryAfterMs: 2000 },
      )
    }

    const bodyBytes = await readBodyWithLimit(request, MAX_BODY_BYTES)
    const form = await parseMultipart(bodyBytes, contentType)

    const originalEntry = form.get('original')
    if (!isFileEntry(originalEntry)) {
      throw new ApiError('invalid_request', 'The upload is missing the original image file.')
    }
    if (originalEntry.size === 0) {
      throw new ApiError('invalid_file', 'The uploaded file is empty.')
    }
    if (originalEntry.size > MAX_ORIGINAL_BYTES) {
      throw new ApiError('file_too_large', 'Images must be 25 MB or smaller.')
    }

    const preparedEntry = form.get('prepared')
    let preparedBytes: Uint8Array | null = null
    if (isFileEntry(preparedEntry) && preparedEntry.size > 0 && preparedEntry.size <= MAX_PREPARED_BYTES) {
      preparedBytes = new Uint8Array(await preparedEntry.arrayBuffer())
    }

    const originalBytes = new Uint8Array(await originalEntry.arrayBuffer())

    const result = await analyzeUpload(
      { originalBytes, preparedBytes, signal: request.signal },
      { env: process.env },
    )

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        ...BASE_HEADERS,
        'content-type': 'application/json; charset=utf-8',
        'x-ratelimit-remaining': String(remaining),
      },
    })
  } catch (error) {
    if (error instanceof ApiError) {
      return jsonError(error)
    }
    console.error(
      '[api/analyze] unexpected failure:',
      error instanceof Error ? error.name : 'unknown error',
    )
    return jsonError(
      new ApiError('internal_error', 'An unexpected server error occurred while analyzing the image.'),
    )
  } finally {
    gate?.release()
  }
}

function enforceSameOrigin(request: Request): void {
  const secFetchSite = request.headers.get('sec-fetch-site')
  if (secFetchSite === 'cross-site') {
    throw new ApiError('cross_origin_blocked', 'Cross-site analysis requests are not allowed.')
  }

  const origin = request.headers.get('origin')
  if (!origin) return

  let originHost: string
  try {
    originHost = new URL(origin).host
  } catch {
    throw new ApiError('cross_origin_blocked', 'The request origin is not valid.')
  }

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  const requestHost = forwardedHost || new URL(request.url).host
  if (originHost !== requestHost) {
    throw new ApiError('cross_origin_blocked', 'Cross-origin analysis requests are not allowed.')
  }
}

async function readBodyWithLimit(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!request.body) {
    throw new ApiError('invalid_request', 'The request body is empty.')
  }

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        throw new ApiError('file_too_large', 'The upload is too large. Images must be 25 MB or smaller.')
      }
      chunks.push(value)
    }
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('invalid_request', 'The upload could not be read completely.')
  }

  const output = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    output.set(chunk, offset)
    offset += chunk.byteLength
  }
  return output
}

async function parseMultipart(
  bytes: Uint8Array<ArrayBuffer>,
  contentType: string,
): Promise<FormData> {
  try {
    const response = new Response(bytes, {
      headers: { 'content-type': contentType },
    })
    return await response.formData()
  } catch {
    throw new ApiError('invalid_request', 'The multipart upload could not be parsed.')
  }
}

function isFileEntry(value: FormDataEntryValue | null): value is File {
  return typeof value !== 'string' && value !== null
}

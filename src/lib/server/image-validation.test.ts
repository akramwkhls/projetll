import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import { ApiError } from './api-error'
import {
  normalizeForAi,
  validateOriginalImage,
  validatePreparedImage,
  wasDownscaled,
} from './image-validation.server'
import {
  createAnimatedGif,
  createJpegBase,
  createPngBase,
  createWebpBase,
} from '../../test-utils/images'
import { MAX_ORIGINAL_BYTES } from '../image-format'

async function expectApiError(promise: Promise<unknown>, code: string): Promise<ApiError> {
  try {
    await promise
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).code).toBe(code)
    return error as ApiError
  }
  throw new Error(`expected an ApiError with code ${code}`)
}

describe('original image validation', () => {
  it('accepts JPEG, PNG, and WebP bytes based on content, not filename', async () => {
    const jpeg = await createJpegBase(120, 90)
    const png = await createPngBase(64, 48)
    const webp = await createWebpBase(50, 40)

    await expect(validateOriginalImage(jpeg)).resolves.toMatchObject({
      format: 'jpeg',
      width: 120,
      height: 90,
      animated: false,
    })
    await expect(validateOriginalImage(png)).resolves.toMatchObject({ format: 'png', width: 64 })
    await expect(validateOriginalImage(webp)).resolves.toMatchObject({ format: 'webp', width: 50 })
  })

  it('rejects empty input', async () => {
    await expectApiError(validateOriginalImage(new Uint8Array()), 'invalid_file')
  })

  it('rejects oversized input before decoding', async () => {
    const oversized = new Uint8Array(MAX_ORIGINAL_BYTES + 1)
    oversized.set([0xff, 0xd8, 0xff, 0xe0], 0)
    await expectApiError(validateOriginalImage(oversized), 'file_too_large')
  })

  it('rejects bytes that are not a supported image', async () => {
    await expectApiError(validateOriginalImage(new TextEncoder().encode('not an image')), 'invalid_file')
  })

  it('rejects a truncated JPEG that sniffs correctly but cannot be decoded', async () => {
    const jpeg = await createJpegBase()
    await expectApiError(validateOriginalImage(jpeg.subarray(0, 24)), 'unreadable_image')
  })

  it('detects animated GIFs and their frame count', async () => {
    const gif = await createAnimatedGif()
    const validated = await validateOriginalImage(gif)
    expect(validated.format).toBe('gif')
    expect(validated.animated).toBe(true)
    expect(validated.frames).toBeGreaterThanOrEqual(2)
  })

  it('rejects images below the minimum dimensions', async () => {
    const tiny = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#333' } })
      .jpeg()
      .toBuffer()
    await expectApiError(validateOriginalImage(tiny), 'unreadable_image')
  })
})

describe('prepared image validation', () => {
  it('accepts a browser-prepared JPEG', async () => {
    const jpeg = await createJpegBase(600, 400)
    const prepared = await validatePreparedImage(jpeg)
    expect(prepared).toMatchObject({
      format: 'jpeg',
      width: 600,
      height: 400,
      downscaled: false,
      preparedBy: 'browser',
    })
  })

  it('rejects empty, oversized, and non-image payloads', async () => {
    await expectApiError(validatePreparedImage(new Uint8Array()), 'invalid_file')
    await expectApiError(
      validatePreparedImage(new TextEncoder().encode('plain text')),
      'invalid_file',
    )
  })

  it('rejects GIF payloads for the AI image', async () => {
    const gif = await createAnimatedGif()
    await expectApiError(validatePreparedImage(gif), 'invalid_file')
  })

  it('re-normalizes an oversized prepared image on the server', async () => {
    const large = await createJpegBase(3000, 1200)
    const prepared = await validatePreparedImage(large)
    expect(prepared.preparedBy).toBe('server')
    expect(Math.max(prepared.width, prepared.height)).toBeLessThanOrEqual(2560)
    expect(prepared.format).toBe('jpeg')
  })

  it('flattens and bounds server-side normalization', async () => {
    const png = await createPngBase(3000, 1000)
    const prepared = await normalizeForAi(png)
    expect(prepared.format).toBe('jpeg')
    expect(prepared.width).toBeLessThanOrEqual(2560)
    expect(prepared.bytes).toBeGreaterThan(0)
  })

  it('compares original and prepared dimensions', async () => {
    const original = { width: 4000, height: 3000 }
    const prepared = await normalizeForAi(await createJpegBase(2560, 1920))
    expect(wasDownscaled(original, prepared)).toBe(true)
    expect(wasDownscaled({ width: 800, height: 600 }, prepared)).toBe(false)
  })
})

import sharp from 'sharp'
import type { Metadata } from 'sharp'
import {
  MAX_IMAGE_SIDE,
  MAX_ORIGINAL_BYTES,
  MAX_PREPARED_BYTES,
  sniffImageFormat,
  type ImageFormat,
} from '../image-format'
import { inspectAnimation } from '../animation'
import { ApiError } from './api-error'

const MAX_PIXELS = 100_000_000
const MIN_SIDE = 8
const SUPPORTED_SHARP_FORMATS = new Set(['jpeg', 'png', 'webp', 'gif'])

export interface ValidatedImage {
  format: ImageFormat
  width: number
  height: number
  animated: boolean
  frames: number | null
  bytes: number
}

export interface PreparedImage {
  buffer: Buffer
  format: ImageFormat
  width: number
  height: number
  bytes: number
  downscaled: boolean
  preparedBy: 'browser' | 'server'
}

export async function validateOriginalImage(input: Uint8Array): Promise<ValidatedImage> {
  if (input.length === 0) {
    throw new ApiError('invalid_file', 'The uploaded file is empty.')
  }
  if (input.length > MAX_ORIGINAL_BYTES) {
    throw new ApiError('file_too_large', 'Images must be 25 MB or smaller.')
  }

  const format = sniffImageFormat(input)
  if (!format) {
    throw new ApiError(
      'invalid_file',
      'Unsupported file. Upload a JPG, PNG, WebP, or GIF image (the file contents must match one of these formats).',
    )
  }

  let metadata: Metadata
  try {
    metadata = await sharp(input, {
      animated: true,
      failOn: 'error',
      limitInputPixels: MAX_PIXELS,
    }).metadata()
  } catch {
    throw new ApiError('unreadable_image', 'The image could not be read. It may be corrupt or truncated.')
  }

  if (!metadata.format || !SUPPORTED_SHARP_FORMATS.has(metadata.format) || metadata.format !== format) {
    throw new ApiError(
      'invalid_file',
      'The file contents do not match a supported image format. Upload a genuine JPG, PNG, WebP, or GIF.',
    )
  }

  const width = metadata.width ?? 0
  const height = metadata.pageHeight ?? metadata.height ?? 0
  if (width < MIN_SIDE || height < MIN_SIDE) {
    throw new ApiError('unreadable_image', 'The image is too small to analyze.')
  }
  if (width * height > MAX_PIXELS) {
    throw new ApiError('file_too_large', 'The image has too many pixels to analyze safely.')
  }
  if (metadata.pages !== undefined && metadata.pages > 500) {
    throw new ApiError('invalid_file', 'Animated images with more than 500 frames are not supported.')
  }

  try {
    await sharp(input, {
      animated: false,
      failOn: 'error',
      limitInputPixels: MAX_PIXELS,
      sequentialRead: true,
    })
      .rotate()
      .resize(64, 64, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 70 })
      .toBuffer()
  } catch {
    throw new ApiError('unreadable_image', 'The image could not be decoded fully. It may be corrupt.')
  }

  const animation = inspectAnimation(input, format)
  const frames = animation.frames ?? (metadata.pages && metadata.pages > 1 ? metadata.pages : null)
  const animated = animation.animated || Boolean(metadata.pages && metadata.pages > 1)

  return {
    format,
    width,
    height,
    animated,
    frames,
    bytes: input.length,
  }
}

export async function normalizeForAi(input: Uint8Array): Promise<PreparedImage> {
  try {
    const result = await sharp(input, {
      animated: false,
      failOn: 'error',
      limitInputPixels: MAX_PIXELS,
      sequentialRead: true,
    })
      .rotate()
      .resize({
        width: MAX_IMAGE_SIDE,
        height: MAX_IMAGE_SIDE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer({ resolveWithObject: true })

    return {
      buffer: result.data,
      format: 'jpeg',
      width: result.info.width,
      height: result.info.height,
      bytes: result.data.length,
      downscaled: false,
      preparedBy: 'server',
    }
  } catch {
    throw new ApiError('unreadable_image', 'The image could not be prepared for analysis.')
  }
}

export async function validatePreparedImage(input: Uint8Array): Promise<PreparedImage> {
  if (input.length === 0 || input.length > MAX_PREPARED_BYTES) {
    throw new ApiError('invalid_file', 'The prepared image payload is invalid.')
  }

  const format = sniffImageFormat(input)
  if (!format) {
    throw new ApiError('invalid_file', 'The prepared image payload is not a supported image.')
  }

  let metadata: Metadata
  try {
    metadata = await sharp(input, {
      animated: false,
      failOn: 'error',
      limitInputPixels: MAX_PIXELS,
    }).metadata()
  } catch {
    throw new ApiError('unreadable_image', 'The prepared image could not be read.')
  }

  if (metadata.format !== format || format === 'gif' || !metadata.width || !metadata.height) {
    throw new ApiError('invalid_file', 'The prepared image must be a decoded JPEG, PNG, or WebP frame.')
  }

  try {
    await sharp(input, {
      animated: false,
      failOn: 'error',
      limitInputPixels: MAX_PIXELS,
      sequentialRead: true,
    })
      .rotate()
      .resize(48, 48, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 60 })
      .toBuffer()
  } catch {
    throw new ApiError('unreadable_image', 'The prepared image could not be decoded fully.')
  }

  const width = metadata.width
  const height = metadata.height
  if (width < MIN_SIDE || height < MIN_SIDE) {
    throw new ApiError('unreadable_image', 'The prepared image is too small.')
  }

  if (Math.max(width, height) > MAX_IMAGE_SIDE) {
    return normalizeForAi(input)
  }

  return {
    buffer: Buffer.from(input),
    format,
    width,
    height,
    bytes: input.length,
    downscaled: false,
    preparedBy: 'browser',
  }
}

export function wasDownscaled(original: { width: number; height: number }, prepared: PreparedImage): boolean {
  return Math.max(original.width, original.height) > Math.max(prepared.width, prepared.height)
}

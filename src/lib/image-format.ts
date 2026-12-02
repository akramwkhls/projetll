export type ImageFormat = 'jpeg' | 'png' | 'webp' | 'gif'

export const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const

export const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024
export const MAX_PREPARED_BYTES = 12 * 1024 * 1024
export const MAX_IMAGE_SIDE = 2560

export function sniffImageFormat(bytes: Uint8Array): ImageFormat | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpeg'
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png'
  }

  if (
    bytes.length >= 12 &&
    ascii(bytes, 0, 4) === 'RIFF' &&
    ascii(bytes, 8, 4) === 'WEBP'
  ) {
    return 'webp'
  }

  if (bytes.length >= 6) {
    const header = ascii(bytes, 0, 6)
    if (header === 'GIF87a' || header === 'GIF89a') {
      return 'gif'
    }
  }

  return null
}

export function mimeTypeFor(format: ImageFormat): string {
  switch (format) {
    case 'jpeg':
      return 'image/jpeg'
    case 'png':
      return 'image/png'
    case 'webp':
      return 'image/webp'
    case 'gif':
      return 'image/gif'
  }
}

export function formatLabel(format: ImageFormat): string {
  switch (format) {
    case 'jpeg':
      return 'JPEG'
    case 'png':
      return 'PNG'
    case 'webp':
      return 'WebP'
    case 'gif':
      return 'GIF'
  }
}

export function isImageFormat(value: unknown): value is ImageFormat {
  return value === 'jpeg' || value === 'png' || value === 'webp' || value === 'gif'
}

export function ascii(bytes: Uint8Array, offset: number, length: number): string {
  let result = ''
  const end = Math.min(bytes.length, offset + length)
  for (let i = offset; i < end; i += 1) {
    result += String.fromCharCode(bytes[i] ?? 0)
  }
  return result
}

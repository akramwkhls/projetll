import { ascii, type ImageFormat } from './image-format'

export interface AnimationInfo {
  animated: boolean
  frames: number | null
}

const STATIC: AnimationInfo = { animated: false, frames: null }

export function inspectAnimation(bytes: Uint8Array, format: ImageFormat): AnimationInfo {
  try {
    switch (format) {
      case 'gif':
        return inspectGif(bytes)
      case 'png':
        return inspectPng(bytes)
      case 'webp':
        return inspectWebp(bytes)
      default:
        return STATIC
    }
  } catch {
    return { animated: false, frames: null }
  }
}

function inspectGif(bytes: Uint8Array): AnimationInfo {
  if (bytes.length < 13) return { animated: false, frames: null }

  const packed = bytes[10] ?? 0
  const globalColorTable = (packed & 0x80) !== 0
  const globalColorTableSize = globalColorTable ? 3 * 2 ** ((packed & 0x07) + 1) : 0
  let pos = 13 + globalColorTableSize
  let frames = 0
  let sawImage = false

  const skipSubBlocks = (start: number): number => {
    let cursor = start
    while (cursor < bytes.length) {
      const size = bytes[cursor] ?? 0
      cursor += 1
      if (size === 0) return cursor
      cursor += size
    }
    return cursor
  }

  for (let guard = 0; guard < 100_000 && pos < bytes.length; guard += 1) {
    const marker = bytes[pos]

    if (marker === 0x3b) break

    if (marker === 0x21) {
      const label = bytes[pos + 1]
      if (label === 0xf9) frames += 1
      pos = skipSubBlocks(pos + 2)
      continue
    }

    if (marker === 0x2c) {
      sawImage = true
      const imagePacked = bytes[pos + 9] ?? 0
      let cursor = pos + 10
      if ((imagePacked & 0x80) !== 0) {
        cursor += 3 * 2 ** ((imagePacked & 0x07) + 1)
      }
      cursor += 1 // LZW minimum code size
      pos = skipSubBlocks(cursor)
      continue
    }

    if (marker === 0x00) {
      pos += 1
      continue
    }

    break
  }

  if (frames === 0 && sawImage) frames = 1
  return { animated: frames > 1, frames: frames || null }
}

function inspectPng(bytes: Uint8Array): AnimationInfo {
  if (bytes.length < 8) return STATIC
  let pos = 8

  for (let guard = 0; guard < 2_000 && pos + 12 <= bytes.length; guard += 1) {
    const length = readU32be(bytes, pos)
    const type = ascii(bytes, pos + 4, 4)
    const dataStart = pos + 8

    if (type === 'acTL' && length >= 8) {
      const frames = readU32be(bytes, dataStart)
      return { animated: frames > 1, frames: frames || null }
    }

    if (type === 'IDAT' || type === 'IEND') break

    pos = dataStart + length + 4
  }

  return STATIC
}

function inspectWebp(bytes: Uint8Array): AnimationInfo {
  if (bytes.length < 12) return STATIC

  let pos = 12
  let frames = 0
  let animationFlag = false

  for (let guard = 0; guard < 10_000 && pos + 8 <= bytes.length; guard += 1) {
    const type = ascii(bytes, pos, 4)
    const size = readU32le(bytes, pos + 4)
    const dataStart = pos + 8

    if (type === 'VP8X' && size >= 1) {
      animationFlag = ((bytes[dataStart] ?? 0) & 0x02) !== 0
    }

    if (type === 'ANMF') frames += 1

    pos = dataStart + size + (size % 2)
  }

  const animated = animationFlag || frames > 1
  return { animated, frames: frames || null }
}

function readU32be(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] ?? 0) << 24) |
    ((bytes[offset + 1] ?? 0) << 16) |
    ((bytes[offset + 2] ?? 0) << 8) |
    (bytes[offset + 3] ?? 0)
  ) >>> 0
}

function readU32le(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] ?? 0) |
    ((bytes[offset + 1] ?? 0) << 8) |
    ((bytes[offset + 2] ?? 0) << 16) |
    ((bytes[offset + 3] ?? 0) << 24)
  ) >>> 0
}

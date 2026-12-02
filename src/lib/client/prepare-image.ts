import { inspectAnimation } from '../animation'
import {
  MAX_IMAGE_SIDE,
  MAX_ORIGINAL_BYTES,
  sniffImageFormat,
  type ImageFormat,
} from '../image-format'

const MAX_PIXELS = 100_000_000

export interface ClientPreparedImage {
  blob: Blob
  format: ImageFormat
  width: number
  height: number
  originalWidth: number
  originalHeight: number
  downscaled: boolean
  animated: boolean
  frames: number | null
}

export class PreparationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PreparationError'
  }
}

export async function prepareImageFile(file: File): Promise<ClientPreparedImage> {
  if (file.size === 0) throw new PreparationError('This file is empty.')
  if (file.size > MAX_ORIGINAL_BYTES) {
    throw new PreparationError('Images must be 25 MB or smaller.')
  }

  const header = new Uint8Array(await file.slice(0, 32).arrayBuffer())
  const format = sniffImageFormat(header)
  if (!format) {
    throw new PreparationError(
      'That file is not a supported image. Use a JPG, PNG, WebP, or GIF.',
    )
  }

  let animation = { animated: false, frames: null as number | null }
  if (format !== 'jpeg') {
    const fullBytes = new Uint8Array(await file.arrayBuffer())
    animation = inspectAnimation(fullBytes, format)
  }

  const source = await decodeSource(file)
  try {
    if (source.width < 1 || source.height < 1) {
      throw new PreparationError('The image has invalid dimensions.')
    }
    if (source.width * source.height > MAX_PIXELS) {
      throw new PreparationError('This image has too many pixels to process in the browser.')
    }

    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(source.width, source.height))
    const width = Math.max(1, Math.round(source.width * scale))
    const height = Math.max(1, Math.round(source.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) {
      throw new PreparationError('This browser could not prepare the image for analysis.')
    }

    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(source.image, 0, 0, width, height)

    const blob = await canvasToJpeg(canvas)
    if (blob.size === 0) {
      throw new PreparationError('The browser could not encode the prepared image.')
    }

    return {
      blob,
      format,
      width,
      height,
      originalWidth: source.width,
      originalHeight: source.height,
      downscaled: scale < 1,
      animated: animation.animated,
      frames: animation.frames,
    }
  } finally {
    source.close()
  }
}

interface DecodedSource {
  image: CanvasImageSource
  width: number
  height: number
  close: () => void
}

async function decodeSource(file: File): Promise<DecodedSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return {
        image: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      }
    } catch {
      try {
        const bitmap = await createImageBitmap(file)
        return {
          image: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          close: () => bitmap.close(),
        }
      } catch {
        // Fall through to an <img> decoder below.
      }
    }
  }

  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.decoding = 'async'
    image.src = url
    await image.decode()
    return {
      image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    }
  } catch {
    URL.revokeObjectURL(url)
    throw new PreparationError(
      'The image could not be decoded. It may be corrupt or use an unsupported encoding.',
    )
  }
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new PreparationError('The browser could not encode the prepared image.'))
      },
      'image/jpeg',
      0.9,
    )
  })
}

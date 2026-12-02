import { sanitizeText } from '../../text'

export interface ExifFields {
  make: string | null
  model: string | null
  software: string | null
  captureDate: string | null
  lens: string | null
  iso: number | null
  exposure: string | null
  aperture: string | null
  focalLength: string | null
  gpsPresent: boolean
  hasCameraDetails: boolean
}

const TYPE_SIZES: Record<number, number> = {
  1: 1, // BYTE
  2: 1, // ASCII
  3: 2, // SHORT
  4: 4, // LONG
  5: 8, // RATIONAL
  6: 1, // SBYTE
  7: 1, // UNDEFINED
  8: 2, // SSHORT
  9: 4, // SLONG
  10: 8, // SRATIONAL
  11: 4, // FLOAT
  12: 8, // DOUBLE
}

const TAG = {
  make: 0x010f,
  model: 0x0110,
  software: 0x0131,
  dateTime: 0x0132,
  dateTimeOriginal: 0x9003,
  dateTimeDigitized: 0x9004,
  exifIfd: 0x8769,
  gpsIfd: 0x8825,
  iso: 0x8827,
  exposureTime: 0x829a,
  fNumber: 0x829d,
  focalLength: 0x920a,
  lensModel: 0xa434,
} as const

interface IfdEntry {
  type: number
  count: number
  valueBytes: Uint8Array | null
}

export function emptyExif(): ExifFields {
  return {
    make: null,
    model: null,
    software: null,
    captureDate: null,
    lens: null,
    iso: null,
    exposure: null,
    aperture: null,
    focalLength: null,
    gpsPresent: false,
    hasCameraDetails: false,
  }
}

export function parseExifTiff(tiff: Uint8Array): ExifFields {
  try {
    return parseExifTiffUnsafe(tiff)
  } catch {
    return emptyExif()
  }
}

function parseExifTiffUnsafe(tiff: Uint8Array): ExifFields {
  if (tiff.length < 8) return emptyExif()

  let littleEndian: boolean
  if (tiff[0] === 0x49 && tiff[1] === 0x49) {
    littleEndian = true
  } else if (tiff[0] === 0x4d && tiff[1] === 0x4d) {
    littleEndian = false
  } else {
    return emptyExif()
  }

  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength)
  if (view.getUint16(2, littleEndian) !== 42) return emptyExif()

  const ifd0Offset = view.getUint32(4, littleEndian)
  const ifd0 = readIfd(view, tiff, ifd0Offset, littleEndian)
  const exifIfdOffset = readUint(ifd0.get(TAG.exifIfd), littleEndian)
  const exifIfd =
    exifIfdOffset !== null && exifIfdOffset > 0 && exifIfdOffset < tiff.length
      ? readIfd(view, tiff, exifIfdOffset, littleEndian)
      : new Map<number, IfdEntry>()

  const make = readAscii(ifd0.get(TAG.make), 80)
  const model = readAscii(ifd0.get(TAG.model), 80)
  const software = readAscii(ifd0.get(TAG.software), 120)
  const dateTime =
    readAscii(exifIfd.get(TAG.dateTimeOriginal), 64) ??
    readAscii(exifIfd.get(TAG.dateTimeDigitized), 64) ??
    readAscii(ifd0.get(TAG.dateTime), 64)

  const lens = readAscii(exifIfd.get(TAG.lensModel), 80)
  const iso = readUint(exifIfd.get(TAG.iso), littleEndian)
  const exposure = readRational(exifIfd.get(TAG.exposureTime), littleEndian)
  const aperture = readRational(exifIfd.get(TAG.fNumber), littleEndian)
  const focal = readRational(exifIfd.get(TAG.focalLength), littleEndian)
  const gpsPresent = ifd0.has(TAG.gpsIfd)

  const hasCameraDetails = Boolean(
    make || model || lens || iso !== null || exposure !== null || aperture !== null || focal !== null,
  )

  return {
    make,
    model,
    software,
    captureDate: normalizeDate(dateTime),
    lens,
    iso: iso !== null && iso > 0 && iso <= 10_000_000 ? iso : null,
    exposure: exposure !== null ? formatExposure(exposure) : null,
    aperture: aperture !== null && aperture > 0 ? `f/${formatNumber(aperture)}` : null,
    focalLength: focal !== null && focal > 0 ? `${formatNumber(focal)} mm` : null,
    gpsPresent,
    hasCameraDetails,
  }
}

function readIfd(
  view: DataView,
  tiff: Uint8Array,
  offset: number,
  littleEndian: boolean,
): Map<number, IfdEntry> {
  const entries = new Map<number, IfdEntry>()
  if (!Number.isInteger(offset) || offset < 8 || offset + 2 > tiff.length) return entries

  const count = view.getUint16(offset, littleEndian)
  if (count > 512) return entries

  for (let index = 0; index < count; index += 1) {
    const entryOffset = offset + 2 + index * 12
    if (entryOffset + 12 > tiff.length) break

    const tag = view.getUint16(entryOffset, littleEndian)
    const type = view.getUint16(entryOffset + 2, littleEndian)
    const valueCount = view.getUint32(entryOffset + 4, littleEndian)
    const unitSize = TYPE_SIZES[type]
    if (!unitSize || valueCount > 1_000_000) continue

    const byteLength = unitSize * valueCount
    let valueBytes: Uint8Array | null = null

    if (byteLength <= 4) {
      valueBytes = tiff.subarray(entryOffset + 8, entryOffset + 8 + byteLength)
    } else {
      const valueOffset = view.getUint32(entryOffset + 8, littleEndian)
      if (valueOffset + byteLength <= tiff.length) {
        valueBytes = tiff.subarray(valueOffset, valueOffset + byteLength)
      }
    }

    entries.set(tag, { type, count: valueCount, valueBytes })
  }

  return entries
}

function readAscii(entry: IfdEntry | undefined, maxLength: number): string | null {
  if (!entry || entry.type !== 2 || !entry.valueBytes) return null
  let end = entry.valueBytes.length
  const nullIndex = entry.valueBytes.indexOf(0)
  if (nullIndex >= 0) end = nullIndex
  const decoded = new TextDecoder('utf-8', { fatal: false }).decode(
    entry.valueBytes.subarray(0, Math.min(end, maxLength * 4)),
  )
  const clean = sanitizeText(decoded, maxLength)
  return clean.length > 0 ? clean : null
}

function readUint(entry: IfdEntry | undefined, littleEndian: boolean): number | null {
  if (!entry || !entry.valueBytes || entry.valueBytes.length < 2) return null
  const view = new DataView(
    entry.valueBytes.buffer,
    entry.valueBytes.byteOffset,
    entry.valueBytes.byteLength,
  )
  if (entry.type === 3 && entry.valueBytes.length >= 2) {
    return view.getUint16(0, littleEndian)
  }
  if ((entry.type === 4 || entry.type === 9) && entry.valueBytes.length >= 4) {
    return view.getUint32(0, littleEndian)
  }
  if (entry.type === 1 && entry.valueBytes.length >= 1) {
    return entry.valueBytes[0] ?? null
  }
  return null
}

function readRational(entry: IfdEntry | undefined, littleEndian: boolean): number | null {
  if (!entry || !entry.valueBytes || entry.valueBytes.length < 8) return null
  if (entry.type !== 5 && entry.type !== 10) return null
  const view = new DataView(
    entry.valueBytes.buffer,
    entry.valueBytes.byteOffset,
    entry.valueBytes.byteLength,
  )
  const denominator = view.getUint32(4, littleEndian)
  const numerator = view.getUint32(0, littleEndian)
  if (denominator === 0) return null
  return numerator / denominator
}

function formatExposure(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return ''
  if (seconds < 0.5) {
    return `1/${Math.max(1, Math.round(1 / seconds))} s`
  }
  return `${formatNumber(seconds)} s`
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return ''
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '')
}

function normalizeDate(value: string | null): string | null {
  if (!value) return null
  const match = /^(\d{4}):(\d{2}):(\d{2})/.exec(value)
  if (!match) return value
  return `${match[1]}-${match[2]}-${match[3]}${value.slice(10)}`
}

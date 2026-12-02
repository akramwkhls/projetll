import { inflateSync } from 'node:zlib'
import { ascii, type ImageFormat } from '../../image-format'
import type { ImageMetadata } from '../../analysis-schema'
import { sanitizeText } from '../../text'
import {
  dedupeMarkers,
  detectGenerationParameters,
  detectGeneratorMarkers,
  detectWorkflowMetadata,
  matchGeneratorName,
  scanManifestBytes,
  type DetectedMarker,
} from './generator-detection.server'
import { emptyExif, parseExifTiff, type ExifFields } from './exif.server'
import { imageMetadataSchema } from '../../analysis-schema'

export interface MetadataFacts {
  format: ImageFormat
  width: number | null
  height: number | null
  bytes: number
  animated: boolean
  frames: number | null
}

interface SoftwareCandidate {
  source: string
  value: string
}

interface RawMetadata {
  exif: ExifFields
  hasExif: boolean
  xmp: string[]
  softwareCandidates: SoftwareCandidate[]
  pngText: Array<{ keyword: string; text: string }>
  c2pa: Uint8Array[]
}

function emptyRaw(): RawMetadata {
  return {
    exif: emptyExif(),
    hasExif: false,
    xmp: [],
    softwareCandidates: [],
    pngText: [],
    c2pa: [],
  }
}

export function parseImageMetadata(bytes: Uint8Array, facts: MetadataFacts): ImageMetadata {
  const raw = emptyRaw()

  switch (facts.format) {
    case 'jpeg':
      parseJpeg(bytes, raw)
      break
    case 'png':
      parsePng(bytes, raw)
      break
    case 'webp':
      parseWebp(bytes, raw)
      break
    case 'gif':
      parseGif(bytes, raw)
      break
  }

  const markers: DetectedMarker[] = []

  if (raw.exif.software) {
    raw.softwareCandidates.unshift({ source: 'EXIF software', value: raw.exif.software })
  }

  for (const candidate of raw.softwareCandidates) {
    markers.push(...detectGeneratorMarkers(candidate.source, candidate.value))
  }

  for (const xmp of raw.xmp) {
    markers.push(...markersFromXmp(xmp))
  }

  for (const chunk of raw.pngText) {
    const key = chunk.keyword.toLowerCase()
    if (key === 'software') {
      markers.push(...detectGeneratorMarkers('PNG Software', chunk.text))
    }
    if (key === 'parameters' || key === 'comment' || key === 'description') {
      const parameterMarker = detectGenerationParameters('PNG parameters', chunk.text)
      if (parameterMarker) markers.push(parameterMarker)
      const name = matchGeneratorName(chunk.text)
      if (name) {
        markers.push({
          source: `PNG ${sanitizeText(chunk.keyword, 24)}`,
          value: `Generator reference: ${name}`,
          strong: true,
        })
      }
    }
    if (['prompt', 'workflow', 'invokeai_metadata', 'invokeai_graph', 'fooocus_scheme'].includes(key)) {
      const workflowMarker = detectWorkflowMetadata(`PNG ${chunk.keyword}`, key, chunk.text)
      if (workflowMarker) markers.push(workflowMarker)
      const name = matchGeneratorName(chunk.text)
      if (name) {
        markers.push({
          source: `PNG ${sanitizeText(chunk.keyword, 24)}`,
          value: `Generator reference: ${name}`,
          strong: true,
        })
      }
    }
  }

  let contentCredentials: ImageMetadata['content_credentials'] = {
    status: 'none_detected',
    standard: null,
    generator_hint: null,
    verified: false,
  }

  if (raw.c2pa.length > 0) {
    const manifest = concatBytes(raw.c2pa, 4 * 1024 * 1024)
    const scanned = scanManifestBytes(manifest, 'C2PA metadata')
    markers.push(...scanned.markers)
    contentCredentials = {
      status: 'marker_present_unverified',
      standard: 'C2PA / JUMBF',
      generator_hint: scanned.generatorHint,
      verified: false,
    }
  }

  const software =
    firstNonEmpty(raw.exif.software, findSoftware(raw.softwareCandidates)) ?? extractXmpTool(raw.xmp[0] ?? '')

  const camera =
    raw.exif.hasCameraDetails
      ? {
          make: raw.exif.make,
          model: raw.exif.model,
          lens: raw.exif.lens,
          iso: raw.exif.iso,
          exposure: raw.exif.exposure,
          aperture: raw.exif.aperture,
          focal_length: raw.exif.focalLength,
        }
      : null

  const finalMarkers = dedupeMarkers(markers).map((marker) => ({
    source: sanitizeText(marker.source, 48),
    value: sanitizeText(marker.value, 160),
    strong: marker.strong,
  }))

  const metadata: ImageMetadata = {
    format: facts.format,
    width: facts.width,
    height: facts.height,
    bytes: facts.bytes,
    animated: facts.animated,
    frames: facts.frames,
    has_camera_exif: raw.hasExif && raw.exif.hasCameraDetails,
    gps_present: raw.exif.gpsPresent,
    camera,
    software: software ? sanitizeText(software, 120) : null,
    capture_date: raw.exif.captureDate ? sanitizeText(raw.exif.captureDate, 64) : null,
    generator_markers: finalMarkers,
    content_credentials: contentCredentials,
  }

  return imageMetadataSchema.parse(metadata)
}

function findSoftware(candidates: SoftwareCandidate[]): string | null {
  for (const candidate of candidates) {
    if (candidate.value) return candidate.value
  }
  return null
}

function markersFromXmp(xmp: string): DetectedMarker[] {
  const markers: DetectedMarker[] = []

  if (/(?:compositeWith)?trainedAlgorithmicMedia/i.test(xmp)) {
    markers.push({
      source: 'XMP DigitalSourceType',
      value: 'IPTC DigitalSourceType: trainedAlgorithmicMedia',
      strong: true,
    })
  }

  const tool = extractXmpTool(xmp)
  if (tool) {
    markers.push(...detectGeneratorMarkers('XMP creator tool', tool))
  }

  return markers
}

function extractXmpTool(xmp: string): string | null {
  const patterns = [
    /<xmp:CreatorTool>([^<]{1,200})<\/xmp:CreatorTool>/i,
    /<photoshop:CreatorTool>([^<]{1,200})<\/photoshop:CreatorTool>/i,
    /<xmpMM:SoftwareAgent>([^<]{1,200})<\/xmpMM:SoftwareAgent>/i,
    /<stEvt:softwareAgent>([^<]{1,200})<\/stEvt:softwareAgent>/i,
    /xmp:CreatorTool="([^"]{1,200})"/i,
    /photoshop:CreatorTool="([^"]{1,200})"/i,
  ]
  for (const pattern of patterns) {
    const match = pattern.exec(xmp)
    if (match?.[1]) {
      const clean = sanitizeText(match[1], 120)
      if (clean) return clean
    }
  }
  return null
}

function parseJpeg(bytes: Uint8Array, raw: RawMetadata): void {
  if (bytes.length < 4) return
  let pos = 2
  const app11: Uint8Array[] = []

  for (let guard = 0; guard < 20_000 && pos + 2 <= bytes.length; guard += 1) {
    if (bytes[pos] !== 0xff) break
    let marker = bytes[pos + 1] ?? 0
    let cursor = pos + 2
    while (marker === 0xff && cursor < bytes.length) {
      marker = bytes[cursor] ?? 0
      cursor += 1
    }

    if (marker === 0xda || marker === 0xd9) break
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      pos = cursor
      continue
    }
    if (cursor + 2 > bytes.length) break

    const length = ((bytes[cursor] ?? 0) << 8) | (bytes[cursor + 1] ?? 0)
    if (length < 2) break
    const segmentStart = cursor + 2
    const segmentEnd = cursor + length
    if (segmentEnd > bytes.length) break
    const payload = bytes.subarray(segmentStart, segmentEnd)

    if (marker === 0xe1) {
      if (startsWith(payload, 'Exif\u0000\u0000')) {
        if (!raw.hasExif) {
          raw.exif = parseExifTiff(payload.subarray(6))
          raw.hasExif = true
        }
      } else if (startsWith(payload, 'http://ns.adobe.com/xap/1.0/\u0000')) {
        addXmp(raw, decodeUtf8(payload.subarray(29)))
      } else if (startsWith(payload, 'http://ns.adobe.com/xmp/extension/\u0000')) {
        addXmp(raw, decodeUtf8(payload.subarray(35)))
      }
    } else if (marker === 0xeb) {
      const snippet = decodeLatin1(payload.subarray(0, Math.min(payload.length, 2048)))
      if (/jumb|c2pa/i.test(snippet) || (payload[0] === 0x4a && payload[1] === 0x50)) {
        app11.push(payload)
        if (raw.c2pa.length < 16) raw.c2pa.push(payload)
      }
    }

    pos = segmentEnd
  }

  if (app11.length > 0) {
    // Segments are often separate JUMBF boxes; retain them all in raw.c2pa.
    for (const segment of app11) {
      if (!raw.c2pa.includes(segment)) raw.c2pa.push(segment)
    }
  }
}

function parsePng(bytes: Uint8Array, raw: RawMetadata): void {
  if (bytes.length < 8) return
  let pos = 8

  for (let guard = 0; guard < 10_000 && pos + 12 <= bytes.length; guard += 1) {
    const length = readU32be(bytes, pos)
    const type = ascii(bytes, pos + 4, 4)
    const dataStart = pos + 8
    const dataEnd = dataStart + length
    if (length > bytes.length || dataEnd > bytes.length) break
    const data = bytes.subarray(dataStart, dataEnd)

    switch (type) {
      case 'eXIf': {
        if (!raw.hasExif) {
          const tiff = startsWith(data, 'Exif\u0000\u0000') ? data.subarray(6) : data
          raw.exif = parseExifTiff(tiff)
          raw.hasExif = true
        }
        break
      }
      case 'caBX': {
        if (raw.c2pa.length < 16) raw.c2pa.push(data)
        break
      }
      case 'tEXt':
      case 'iTXt':
      case 'zTXt': {
        const parsed = parsePngTextChunk(type, data)
        if (parsed) {
          if (parsed.keyword.toLowerCase() === 'xml:com.adobe.xmp') {
            addXmp(raw, parsed.text)
          } else {
            if (parsed.keyword.toLowerCase() === 'software') {
              raw.softwareCandidates.push({ source: 'PNG Software', value: parsed.text })
            }
            raw.pngText.push(parsed)
          }
        }
        break
      }
      case 'IEND':
        pos = dataEnd + 4
        continue
    }

    pos = dataEnd + 4
  }
}

function parseWebp(bytes: Uint8Array, raw: RawMetadata): void {
  if (bytes.length < 12) return
  let pos = 12

  for (let guard = 0; guard < 10_000 && pos + 8 <= bytes.length; guard += 1) {
    const type = ascii(bytes, pos, 4)
    const length = readU32le(bytes, pos + 4)
    const dataStart = pos + 8
    const dataEnd = dataStart + length
    if (length > bytes.length || dataEnd > bytes.length) break
    const data = bytes.subarray(dataStart, dataEnd)

    if (type === 'EXIF' && !raw.hasExif) {
      const tiff = startsWith(data, 'Exif\u0000\u0000') ? data.subarray(6) : data
      raw.exif = parseExifTiff(tiff)
      raw.hasExif = true
    } else if (type === 'XMP ') {
      addXmp(raw, decodeUtf8(data))
    } else if (type === 'C2PA' || type === 'jumb' || type === 'JUMB') {
      if (raw.c2pa.length < 16) raw.c2pa.push(data)
    }

    pos = dataEnd + (length % 2)
  }
}

function parseGif(bytes: Uint8Array, raw: RawMetadata): void {
  if (bytes.length < 13) return
  const packed = bytes[10] ?? 0
  let pos = 13 + ((packed & 0x80) !== 0 ? 3 * 2 ** ((packed & 0x07) + 1) : 0)
  let xmp = ''

  const readSubBlocks = (start: number, collect: (chunk: Uint8Array) => void): number => {
    let cursor = start
    while (cursor < bytes.length) {
      const size = bytes[cursor] ?? 0
      cursor += 1
      if (size === 0) return cursor
      const end = cursor + size
      if (end > bytes.length) return bytes.length
      collect(bytes.subarray(cursor, end))
      cursor = end
    }
    return cursor
  }

  for (let guard = 0; guard < 100_000 && pos < bytes.length; guard += 1) {
    const marker = bytes[pos]
    if (marker === 0x3b) break
    if (marker === 0x21) {
      const label = bytes[pos + 1]
      if (label === 0xff) {
        const size = bytes[pos + 2] ?? 0
        if (size === 11) {
          const identifier = ascii(bytes, pos + 3, 11)
          if (identifier === 'XMP DataXMP') {
            readSubBlocks(pos + 14, (chunk) => {
              if (xmp.length < 512 * 1024) xmp += decodeLatin1(chunk)
            })
          }
        }
      }
      pos = readSubBlocks(pos + 2, () => {})
      continue
    }
    if (marker === 0x2c) {
      const imagePacked = bytes[pos + 9] ?? 0
      let cursor = pos + 10
      if ((imagePacked & 0x80) !== 0) cursor += 3 * 2 ** ((imagePacked & 0x07) + 1)
      cursor += 1
      pos = readSubBlocks(cursor, () => {})
      continue
    }
    if (marker === 0x00) {
      pos += 1
      continue
    }
    break
  }

  if (xmp) addXmp(raw, xmp)
}

function addXmp(raw: RawMetadata, xmp: string): void {
  if (!xmp) return
  const clean = xmp.slice(0, 512 * 1024)
  if (raw.xmp.length >= 8) return
  raw.xmp.push(clean)
  const tool = extractXmpTool(clean)
  if (tool) raw.softwareCandidates.push({ source: 'XMP creator tool', value: tool })
}

function parsePngTextChunk(
  type: string,
  data: Uint8Array,
): { keyword: string; text: string } | null {
  const nullIndex = data.indexOf(0)
  if (nullIndex <= 0 || nullIndex > 79) return null
  const keyword = decodeLatin1(data.subarray(0, nullIndex))

  if (type === 'tEXt') {
    return { keyword, text: decodeLatin1(data.subarray(nullIndex + 1, nullIndex + 1 + 100 * 1024)) }
  }

  if (type === 'zTXt') {
    const compressed = data.subarray(nullIndex + 2)
    try {
      const inflated = inflateSync(compressed, { maxOutputLength: 512 * 1024 })
      return { keyword, text: decodeLatin1(inflated) }
    } catch {
      return null
    }
  }

  // iTXt: keyword\0 compressionFlag compressionMethod language\0 translated\0 text
  const compressionFlag = data[nullIndex + 1] ?? 0
  let cursor = nullIndex + 3
  const languageEnd = data.indexOf(0, cursor)
  if (languageEnd < 0) return null
  cursor = languageEnd + 1
  const translatedEnd = data.indexOf(0, cursor)
  if (translatedEnd < 0) return null
  cursor = translatedEnd + 1
  const textBytes = data.subarray(cursor)

  if (compressionFlag === 1) {
    try {
      const inflated = inflateSync(textBytes, { maxOutputLength: 512 * 1024 })
      return { keyword, text: decodeUtf8(inflated) }
    } catch {
      return null
    }
  }

  return { keyword, text: decodeUtf8(textBytes.subarray(0, 100 * 1024)) }
}

function decodeUtf8(bytes: Uint8Array): string {
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes)
}

function decodeLatin1(bytes: Uint8Array): string {
  return new TextDecoder('latin1').decode(bytes)
}

function startsWith(bytes: Uint8Array, prefix: string): boolean {
  if (bytes.length < prefix.length) return false
  for (let index = 0; index < prefix.length; index += 1) {
    if (bytes[index] !== prefix.charCodeAt(index)) return false
  }
  return true
}

function firstNonEmpty(...values: Array<string | null | undefined>): string | null {
  for (const value of values) {
    if (value && value.trim()) return value
  }
  return null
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

function concatBytes(chunks: Uint8Array[], limit: number): Uint8Array {
  const total = Math.min(
    limit,
    chunks.reduce((sum, chunk) => sum + chunk.length, 0),
  )
  const output = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    if (offset >= total) break
    const take = Math.min(chunk.length, total - offset)
    output.set(chunk.subarray(0, take), offset)
    offset += take
  }
  return output
}

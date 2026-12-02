import sharp from 'sharp'

export interface ExifOptions {
  make?: string
  model?: string
  software?: string
  dateTime?: string
  dateTimeOriginal?: string
  lensModel?: string
  iso?: number
  exposure?: [number, number]
  fNumber?: [number, number]
  focalLength?: [number, number]
  gps?: boolean
}

export async function createJpegBase(
  width = 80,
  height = 60,
): Promise<Uint8Array<ArrayBuffer>> {
  return copyBytes(
    await sharp({
      create: { width, height, channels: 3, background: '#6f8f83' },
    })
      .jpeg({ quality: 90 })
      .toBuffer(),
  )
}

export async function createPngBase(width = 80, height = 60): Promise<Uint8Array<ArrayBuffer>> {
  return copyBytes(
    await sharp({
      create: { width, height, channels: 3, background: '#6f8f83' },
    })
      .png()
      .toBuffer(),
  )
}

export async function createWebpBase(width = 80, height = 60): Promise<Uint8Array<ArrayBuffer>> {
  return copyBytes(
    await sharp({
      create: { width, height, channels: 3, background: '#6f8f83' },
    })
      .webp()
      .toBuffer(),
  )
}

export async function createGifBase(width = 80, height = 60): Promise<Uint8Array<ArrayBuffer>> {
  return copyBytes(
    await sharp({
      create: { width, height, channels: 3, background: '#6f8f83' },
    })
      .gif()
      .toBuffer(),
  )
}

export async function createAnimatedGif(
  width = 32,
  height = 32,
): Promise<Uint8Array<ArrayBuffer>> {
  const red = await sharp({
    create: { width, height, channels: 3, background: '#b52d2d' },
  })
    .png()
    .toBuffer()
  const blue = await sharp({
    create: { width, height, channels: 3, background: '#2d3fb5' },
  })
    .png()
    .toBuffer()
  return copyBytes(await sharp([red, blue], { join: { animated: true } }).gif().toBuffer())
}

function copyBytes(input: Uint8Array): Uint8Array<ArrayBuffer> {
  const output = new Uint8Array(input.length)
  output.set(input)
  return output
}

export function withJpegExif(jpeg: Uint8Array, options: ExifOptions): Uint8Array {
  const tiff = buildExifTiff(options)
  const payload = concatBytes([
    new TextEncoder().encode('Exif\u0000\u0000'),
    tiff,
  ])
  return insertJpegSegment(jpeg, 0xe1, payload)
}

export function withJpegXmp(jpeg: Uint8Array, xmp: string): Uint8Array {
  const payload = new TextEncoder().encode(`http://ns.adobe.com/xap/1.0/\u0000${xmp}`)
  return insertJpegSegment(jpeg, 0xe1, payload)
}

export function withJpegC2pa(jpeg: Uint8Array, manifest: string): Uint8Array {
  const payload = concatBytes([
    new Uint8Array([0x4a, 0x50, 0x6a, 0x75, 0x6d, 0x62]),
    new TextEncoder().encode(manifest),
  ])
  return insertJpegSegment(jpeg, 0xeb, payload)
}

export function withPngText(
  png: Uint8Array,
  entries: Array<{ keyword: string; text: string }>,
): Uint8Array {
  const chunks = entries.map((entry) =>
    pngChunk(
      'tEXt',
      concatBytes([
        new TextEncoder().encode(entry.keyword),
        new Uint8Array([0]),
        new TextEncoder().encode(entry.text),
      ]),
    ),
  )
  const insertAt = 8 + 8 + readU32be(png, 8) + 4
  return concatBytes([png.subarray(0, insertAt), ...chunks, png.subarray(insertAt)])
}

export function withWebpChunk(webp: Uint8Array, fourcc: string, data: Uint8Array): Uint8Array {
  if (asciiAt(webp, 0, 4) !== 'RIFF' || asciiAt(webp, 8, 4) !== 'WEBP') {
    throw new Error('not a WebP file')
  }
  const chunk = new Uint8Array(8 + data.length + (data.length % 2))
  chunk.set(new TextEncoder().encode(fourcc), 0)
  writeU32le(chunk, 4, data.length)
  chunk.set(data, 8)
  const output = concatBytes([webp.subarray(0, 12), chunk, webp.subarray(12)])
  writeU32le(output, 4, output.length - 8)
  return output
}

export function withGifXmp(gif: Uint8Array, xmp: string): Uint8Array {
  const packed = gif[10] ?? 0
  const headerLength = 13 + ((packed & 0x80) !== 0 ? 3 * 2 ** ((packed & 0x07) + 1) : 0)
  const subBlocks: number[] = []
  const text = new TextEncoder().encode(xmp)
  for (let offset = 0; offset < text.length; offset += 255) {
    const slice = text.subarray(offset, Math.min(offset + 255, text.length))
    subBlocks.push(slice.length, ...slice)
  }
  subBlocks.push(0)
  const extension = new Uint8Array([
    0x21,
    0xff,
    0x0b,
    ...new TextEncoder().encode('XMP DataXMP'),
    ...subBlocks,
  ])
  return concatBytes([gif.subarray(0, headerLength), extension, gif.subarray(headerLength)])
}

export function trainedAlgorithmicXmp(): string {
  return [
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">',
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
    '<rdf:Description ',
    'xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" ',
    'Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"/>',
    '</rdf:RDF>',
    '</x:xmpmeta>',
  ].join('')
}

export function buildExifTiff(options: ExifOptions): Uint8Array {
  interface TagEntry {
    tag: number
    type: number
    count: number
    data: Uint8Array
  }

  const asciiEntry = (tag: number, value?: string): TagEntry | null =>
    value
      ? { tag, type: 2, count: new TextEncoder().encode(value).length + 1, data: ascii(value) }
      : null
  const shortEntry = (tag: number, value?: number): TagEntry | null =>
    value === undefined ? null : { tag, type: 3, count: 1, data: u16(value) }
  const rationalEntry = (tag: number, value?: [number, number]): TagEntry | null =>
    value ? { tag, type: 5, count: 1, data: rational(value[0], value[1]) } : null
  const longEntry = (tag: number, value: number): TagEntry => ({
    tag,
    type: 4,
    count: 1,
    data: u32(value),
  })

  const ifd0TableSizeFor = (count: number) => 2 + count * 12 + 4
  const ifd0Tags = [
    asciiEntry(0x010f, options.make),
    asciiEntry(0x0110, options.model),
    asciiEntry(0x0131, options.software),
    asciiEntry(0x0132, options.dateTime),
  ].filter((entry): entry is TagEntry => entry !== null)
  if (options.gps) ifd0Tags.push(longEntry(0x8825, 0))
  ifd0Tags.push(longEntry(0x8769, 0))
  ifd0Tags.sort((a, b) => a.tag - b.tag)

  const exifTags = [
    asciiEntry(0x9003, options.dateTimeOriginal),
    asciiEntry(0xa434, options.lensModel),
    shortEntry(0x8827, options.iso),
    rationalEntry(0x829a, options.exposure),
    rationalEntry(0x829d, options.fNumber),
    rationalEntry(0x920a, options.focalLength),
  ]
    .filter((entry): entry is TagEntry => entry !== null)
    .sort((a, b) => a.tag - b.tag)

  const externalSize = (entries: TagEntry[]) =>
    entries.reduce((total, entry) => total + (entry.data.length > 4 ? align2(entry.data.length) : 0), 0)

  const ifd0End = 8 + ifd0TableSizeFor(ifd0Tags.length) + externalSize(ifd0Tags)
  const exifOffset = align2(ifd0End)
  const exifEnd =
    exifOffset +
    ifd0TableSizeFor(exifTags.length) +
    externalSize(exifTags) +
    16

  const buffer = new Uint8Array(exifEnd)
  buffer[0] = 0x49
  buffer[1] = 0x49
  const view = new DataView(buffer.buffer)
  view.setUint16(2, 42, true)
  view.setUint32(4, 8, true)

  const exifIndex = ifd0Tags.findIndex((entry) => entry.tag === 0x8769)
  if (exifIndex >= 0) ifd0Tags[exifIndex] = longEntry(0x8769, exifOffset)

  const writeIfd = (entries: TagEntry[], offset: number): number => {
    view.setUint16(offset, entries.length, true)
    let dataCursor = offset + 2 + entries.length * 12 + 4
    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index]!
      const entryOffset = offset + 2 + index * 12
      view.setUint16(entryOffset, entry.tag, true)
      view.setUint16(entryOffset + 2, entry.type, true)
      view.setUint32(entryOffset + 4, entry.count, true)
      if (entry.data.length <= 4) {
        buffer.set(entry.data, entryOffset + 8)
      } else {
        dataCursor = align2(dataCursor)
        view.setUint32(entryOffset + 8, dataCursor, true)
        buffer.set(entry.data, dataCursor)
        dataCursor += entry.data.length
      }
    }
    view.setUint32(offset + 2 + entries.length * 12, 0, true)
    return dataCursor
  }

  writeIfd(ifd0Tags, 8)
  writeIfd(exifTags, exifOffset)
  return buffer
}

export function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const output = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.length, 0))
  let offset = 0
  for (const chunk of chunks) {
    output.set(chunk, offset)
    offset += chunk.length
  }
  return output
}

function insertJpegSegment(jpeg: Uint8Array, marker: number, payload: Uint8Array): Uint8Array {
  if (payload.length + 2 > 0xffff) throw new Error('JPEG segment too large')
  const segment = new Uint8Array(4 + payload.length)
  segment[0] = 0xff
  segment[1] = marker
  segment[2] = (payload.length + 2) >> 8
  segment[3] = (payload.length + 2) & 0xff
  segment.set(payload, 4)
  return concatBytes([jpeg.subarray(0, 2), segment, jpeg.subarray(2)])
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = new TextEncoder().encode(type)
  const chunk = new Uint8Array(12 + data.length)
  writeU32be(chunk, 0, data.length)
  chunk.set(typeBytes, 4)
  chunk.set(data, 8)
  writeU32be(chunk, 8 + data.length, crc32(concatBytes([typeBytes, data])))
  return chunk
}

function ascii(value: string): Uint8Array {
  const text = new TextEncoder().encode(value)
  const bytes = new Uint8Array(text.length + 1)
  bytes.set(text)
  return bytes
}

function u16(value: number): Uint8Array {
  const bytes = new Uint8Array(2)
  new DataView(bytes.buffer).setUint16(0, value, true)
  return bytes
}

function u32(value: number): Uint8Array {
  const bytes = new Uint8Array(4)
  new DataView(bytes.buffer).setUint32(0, value, true)
  return bytes
}

function rational(numerator: number, denominator: number): Uint8Array {
  const bytes = new Uint8Array(8)
  const view = new DataView(bytes.buffer)
  view.setUint32(0, numerator, true)
  view.setUint32(4, denominator, true)
  return bytes
}

function align2(value: number): number {
  return value % 2 === 0 ? value : value + 1
}

function readU32be(bytes: Uint8Array, offset: number): number {
  return (
    (((bytes[offset] ?? 0) << 24) |
      ((bytes[offset + 1] ?? 0) << 16) |
      ((bytes[offset + 2] ?? 0) << 8) |
      (bytes[offset + 3] ?? 0)) >>>
    0
  )
}

function writeU32be(bytes: Uint8Array, offset: number, value: number): void {
  bytes[offset] = (value >>> 24) & 0xff
  bytes[offset + 1] = (value >>> 16) & 0xff
  bytes[offset + 2] = (value >>> 8) & 0xff
  bytes[offset + 3] = value & 0xff
}

function writeU32le(bytes: Uint8Array, offset: number, value: number): void {
  bytes[offset] = value & 0xff
  bytes[offset + 1] = (value >>> 8) & 0xff
  bytes[offset + 2] = (value >>> 16) & 0xff
  bytes[offset + 3] = (value >>> 24) & 0xff
}

function asciiAt(bytes: Uint8Array, offset: number, length: number): string {
  return new TextDecoder('latin1').decode(bytes.subarray(offset, offset + length))
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of data) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

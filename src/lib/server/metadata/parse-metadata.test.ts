import { describe, expect, it } from 'vitest'
import type { ImageFormat } from '../../image-format'
import { parseImageMetadata, type MetadataFacts } from './parse-metadata.server'
import {
  createGifBase,
  createJpegBase,
  createPngBase,
  createWebpBase,
  trainedAlgorithmicXmp,
  withGifXmp,
  withJpegC2pa,
  withJpegExif,
  withJpegXmp,
  withPngText,
  withWebpChunk,
} from '../../../test-utils/images'

function facts(format: ImageFormat, bytes: Uint8Array, overrides: Partial<MetadataFacts> = {}): MetadataFacts {
  return {
    format,
    width: 80,
    height: 60,
    bytes: bytes.length,
    animated: false,
    frames: null,
    ...overrides,
  }
}

describe('image metadata parsing', () => {
  it('reads camera EXIF and an editing-software tag without calling it AI', async () => {
    const jpeg = withJpegExif(await createJpegBase(), {
      make: 'Canon',
      model: 'EOS R6',
      software: 'Adobe Photoshop 26.0 (Windows)',
      dateTimeOriginal: '2024:05:01 12:30:00',
      lensModel: 'RF24-70mm F2.8 L IS USM',
      iso: 400,
      exposure: [1, 250],
      fNumber: [28, 10],
      focalLength: [50, 1],
      gps: true,
    })

    const metadata = parseImageMetadata(jpeg, facts('jpeg', jpeg))

    expect(metadata.has_camera_exif).toBe(true)
    expect(metadata.gps_present).toBe(true)
    expect(metadata.camera).toMatchObject({
      make: 'Canon',
      model: 'EOS R6',
      lens: 'RF24-70mm F2.8 L IS USM',
      iso: 400,
      exposure: '1/250 s',
      aperture: 'f/2.8',
      focal_length: '50 mm',
    })
    expect(metadata.software).toBe('Adobe Photoshop 26.0 (Windows)')
    expect(metadata.capture_date).toBe('2024-05-01 12:30:00')
    expect(metadata.generator_markers).toEqual([])
  })

  it('flags XMP trainedAlgorithmicMedia as a strong marker', async () => {
    const jpeg = withJpegXmp(await createJpegBase(), trainedAlgorithmicXmp())
    const metadata = parseImageMetadata(jpeg, facts('jpeg', jpeg))

    expect(metadata.generator_markers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: 'XMP DigitalSourceType',
          strong: true,
        }),
      ]),
    )
  })

  it('does not treat an ordinary Photoshop XMP creator tool as an AI marker', async () => {
    const xmp =
      '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmp:CreatorTool="Adobe Photoshop 26.0"/></rdf:RDF></x:xmpmeta>'
    const jpeg = withJpegXmp(await createJpegBase(), xmp)
    const metadata = parseImageMetadata(jpeg, facts('jpeg', jpeg))

    expect(metadata.software).toBe('Adobe Photoshop 26.0')
    expect(metadata.generator_markers).toEqual([])
  })

  it('detects Stable Diffusion generation parameters in PNG text', async () => {
    const base = await createPngBase()
    const png = withPngText(base, [
      {
        keyword: 'parameters',
        text: 'a quiet street\nNegative prompt: blur\nSteps: 28, Sampler: DPM++ 2M, CFG scale: 7, Seed: 12345, Model: sd_xl_base_1.0',
      },
    ])
    const metadata = parseImageMetadata(png, facts('png', png))

    expect(metadata.generator_markers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: 'PNG parameters',
          strong: true,
        }),
      ]),
    )
  })

  it('detects a generator named in PNG Software text', async () => {
    const base = await createPngBase()
    const png = withPngText(base, [{ keyword: 'Software', text: 'ComfyUI 0.3.40' }])
    const metadata = parseImageMetadata(png, facts('png', png))

    expect(metadata.software).toBe('ComfyUI 0.3.40')
    expect(metadata.generator_markers.some((marker) => marker.strong)).toBe(true)
  })

  it('returns empty marker lists for a clean PNG', async () => {
    const png = await createPngBase()
    const metadata = parseImageMetadata(png, facts('png', png))

    expect(metadata.has_camera_exif).toBe(false)
    expect(metadata.software).toBeNull()
    expect(metadata.generator_markers).toEqual([])
    expect(metadata.content_credentials).toEqual({
      status: 'none_detected',
      standard: null,
      generator_hint: null,
      verified: false,
    })
  })

  it('reads Midjourney from WebP XMP', async () => {
    const webp = withWebpChunk(await createWebpBase(), 'XMP ', new TextEncoder().encode(trainedAlgorithmicXmp()))
    const metadata = parseImageMetadata(webp, facts('webp', webp))

    expect(metadata.format).toBe('webp')
    expect(metadata.generator_markers.some((marker) => marker.strong)).toBe(true)
  })

  it('reads generator markers from GIF XMP', async () => {
    const gif = withGifXmp(await createGifBase(), trainedAlgorithmicXmp())
    const metadata = parseImageMetadata(gif, facts('gif', gif, { animated: true, frames: 2 }))

    expect(metadata.animated).toBe(true)
    expect(metadata.frames).toBe(2)
    expect(metadata.generator_markers.some((marker) => marker.strong)).toBe(true)
  })

  it('marks C2PA presence as unverified and never claims signature verification', async () => {
    const jpeg = withJpegC2pa(
      await createJpegBase(),
      'jumbf manifest c2pa digitalSourceType trainedAlgorithmicMedia adobe firefly',
    )
    const metadata = parseImageMetadata(jpeg, facts('jpeg', jpeg))

    expect(metadata.content_credentials).toEqual({
      status: 'marker_present_unverified',
      standard: 'C2PA / JUMBF',
      generator_hint: 'Adobe Firefly',
      verified: false,
    })
    expect(metadata.generator_markers.some((marker) => marker.strong)).toBe(true)
  })

  it('reads an EXIF software tag naming a generator', async () => {
    const jpeg = withJpegExif(await createJpegBase(), { software: 'Stable Diffusion WebUI' })
    const metadata = parseImageMetadata(jpeg, facts('jpeg', jpeg))

    expect(metadata.software).toBe('Stable Diffusion WebUI')
    expect(metadata.generator_markers).toEqual(
      expect.arrayContaining([expect.objectContaining({ source: 'EXIF software', strong: true })]),
    )
  })

  it('limits the number of reported markers', async () => {
    const base = await createPngBase()
    const png = withPngText(base, [
      { keyword: 'Software', text: 'Midjourney' },
      { keyword: 'parameters', text: 'Steps: 20, Sampler: Euler, Seed: 5, Stable Diffusion XL' },
      { keyword: 'prompt', text: '{"class_type":"KSampler"} ComfyUI' },
      { keyword: 'workflow', text: '{"nodes":[]}' },
    ])
    const metadata = parseImageMetadata(png, facts('png', png))

    expect(metadata.generator_markers.length).toBeLessThanOrEqual(8)
  })
})

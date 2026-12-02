import { sanitizeText } from '../../text'

export interface DetectedMarker {
  source: string
  value: string
  strong: boolean
}

interface GeneratorPattern {
  name: string
  pattern: RegExp
}

const GENERATOR_PATTERNS: GeneratorPattern[] = [
  { name: 'Adobe Firefly', pattern: /\badobe\s+firefly\b|\bfirefly image (?:model|\d)/i },
  { name: 'Midjourney', pattern: /\bmidjourney\b/i },
  { name: 'DALL·E', pattern: /\bdall[\s._-]?e\b/i },
  { name: 'Stable Diffusion', pattern: /\bstable[\s-]?diffusion\b/i },
  { name: 'SDXL', pattern: /\bsdxl\b/i },
  { name: 'ComfyUI', pattern: /\bcomfy\s?ui\b/i },
  { name: 'AUTOMATIC1111', pattern: /\bautomatic1111\b|\ba1111\b/i },
  { name: 'Stable Diffusion Forge', pattern: /\bsd\s*forge\b|\bstable diffusion forge\b/i },
  { name: 'Fooocus', pattern: /\bfooocus\b/i },
  { name: 'NovelAI', pattern: /\bnovelai\b/i },
  { name: 'InvokeAI', pattern: /\binvoke\s?ai\b/i },
  { name: 'Leonardo AI', pattern: /\bleonardo\s*(?:ai|\.ai)\b/i },
  { name: 'Ideogram', pattern: /\bideogram\b/i },
  { name: 'FLUX', pattern: /\bflux(?:\.1| pro| dev| schnell)\b|black forest labs/i },
  { name: 'Google Imagen', pattern: /\b(?:google\s+)?imagen[\s-]*[234]\b/i },
  { name: 'Playground AI', pattern: /\bplayground\s+(?:ai|v\d)/i },
  { name: 'NightCafe', pattern: /\bnightcafe\b/i },
  { name: 'DreamStudio', pattern: /\bdreamstudio\b/i },
  { name: 'Bing Image Creator', pattern: /\bbing image creator\b/i },
  { name: 'Microsoft Designer', pattern: /\bmicrosoft designer\b|\bcopilot image creator\b/i },
  { name: 'Recraft', pattern: /\brecraft\b/i },
  { name: 'Grok Imagine', pattern: /\bgrok imagine\b/i },
]

export function matchGeneratorName(raw: string): string | null {
  for (const generator of GENERATOR_PATTERNS) {
    if (generator.pattern.test(raw)) return generator.name
  }
  return null
}

export function detectGeneratorMarkers(source: string, raw: string): DetectedMarker[] {
  const markers: DetectedMarker[] = []
  const cleanValue = sanitizeText(raw, 160)
  if (!cleanValue) return markers

  if (/(?:compositeWith)?trainedAlgorithmicMedia/i.test(raw)) {
    markers.push({
      source,
      value: 'IPTC DigitalSourceType: trainedAlgorithmicMedia',
      strong: true,
    })
  }

  const generator = matchGeneratorName(raw)
  if (generator) {
    markers.push({
      source,
      value: cleanValue,
      strong: true,
    })
  }

  return markers
}

export function detectGenerationParameters(source: string, text: string): DetectedMarker | null {
  if (
    /(?:^|\n)\s*Steps\s*:\s*\d+/i.test(text) &&
    /(?:Sampler|CFG scale|Seed|Model hash|Denoising strength)\s*:/i.test(text)
  ) {
    return {
      source,
      value: 'Embedded Stable Diffusion generation parameters (steps, sampler, seed)',
      strong: true,
    }
  }
  return null
}

export function detectWorkflowMetadata(source: string, keyword: string, text: string): DetectedMarker | null {
  const key = keyword.toLowerCase()
  if ((key === 'prompt' || key === 'workflow') && /"(?:class_type|nodes|KSampler|CheckpointLoader)"/i.test(text)) {
    return {
      source,
      value: 'Embedded ComfyUI workflow metadata',
      strong: true,
    }
  }
  if ((key === 'invokeai_metadata' || key === 'invokeai_graph') && /invokeai|scheduler|steps/i.test(text)) {
    return {
      source,
      value: 'Embedded InvokeAI generation metadata',
      strong: true,
    }
  }
  if (key === 'fooocus_scheme' || /fooocus/i.test(text)) {
    return {
      source,
      value: 'Embedded Fooocus generation metadata',
      strong: true,
    }
  }
  if (key === 'description' && /novelai/i.test(text)) {
    return {
      source,
      value: 'NovelAI generation metadata',
      strong: true,
    }
  }
  return null
}

export function scanManifestBytes(
  bytes: Uint8Array,
  source: string,
): { markers: DetectedMarker[]; generatorHint: string | null } {
  const decoder = new TextDecoder('latin1')
  const sample = decoder.decode(bytes.subarray(0, Math.min(bytes.length, 2 * 1024 * 1024)))
  const markers: DetectedMarker[] = []

  if (/trainedAlgorithmicMedia/i.test(sample)) {
    markers.push({
      source,
      value: 'Manifest references trainedAlgorithmicMedia',
      strong: true,
    })
  }

  const generator = matchGeneratorName(sample)
  if (generator) {
    markers.push({
      source,
      value: `Manifest names ${generator}`,
      strong: true,
    })
  }

  return { markers, generatorHint: generator }
}

export function dedupeMarkers(markers: DetectedMarker[]): DetectedMarker[] {
  const seen = new Set<string>()
  const result: DetectedMarker[] = []
  for (const marker of markers) {
    const key = `${marker.source.toLowerCase()}::${marker.value.toLowerCase()}`
    if (seen.has(key)) continue
    seen.add(key)
    result.push(marker)
    if (result.length >= 8) break
  }
  return result
}

export function hasStrongMarkers(markers: DetectedMarker[]): boolean {
  return markers.some((marker) => marker.strong)
}

export type VerdictKey =
  | 'ai_generated'
  | 'likely_ai'
  | 'inconclusive'
  | 'likely_real'
  | 'real_photo'

export type VerdictTone = 'critical' | 'warning' | 'neutral' | 'positive' | 'affirmative'

export interface Verdict {
  key: VerdictKey
  label: string
  description: string
  minScore: number
  maxScore: number
  tone: VerdictTone
}

export const AI_METADATA_SCORE_FLOOR = 95

export const VERDICT_BANDS: readonly Verdict[] = [
  {
    key: 'ai_generated',
    label: 'AI generated',
    description: 'The evidence strongly points to synthetic generation.',
    minScore: 80,
    maxScore: 100,
    tone: 'critical',
  },
  {
    key: 'likely_ai',
    label: 'Likely AI',
    description: 'Several signals suggest synthetic generation, but alternatives remain.',
    minScore: 60,
    maxScore: 79,
    tone: 'warning',
  },
  {
    key: 'inconclusive',
    label: 'Inconclusive',
    description: 'The visual evidence is mixed or insufficient to lean either way.',
    minScore: 40,
    maxScore: 59,
    tone: 'neutral',
  },
  {
    key: 'likely_real',
    label: 'Likely real',
    description: 'Most signals are consistent with a photograph, with some uncertainty.',
    minScore: 20,
    maxScore: 39,
    tone: 'positive',
  },
  {
    key: 'real_photo',
    label: 'Real photo',
    description: 'The evidence is mostly consistent with an authentic photograph.',
    minScore: 0,
    maxScore: 19,
    tone: 'affirmative',
  },
]

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0
  return Math.min(100, Math.max(0, Math.round(score)))
}

export function computeVerdict(score: number): Verdict {
  const normalized = clampScore(score)
  const band = VERDICT_BANDS.find(
    (candidate) => normalized >= candidate.minScore && normalized <= candidate.maxScore,
  )
  return band ?? VERDICT_BANDS[VERDICT_BANDS.length - 1]!
}

export interface ScoreFloorResult {
  score: number
  raised: boolean
}

export function applyAiMetadataFloor(score: number, hasStrongAiMetadata: boolean): ScoreFloorResult {
  const normalized = clampScore(score)
  if (!hasStrongAiMetadata || normalized >= AI_METADATA_SCORE_FLOOR) {
    return { score: normalized, raised: false }
  }
  return { score: AI_METADATA_SCORE_FLOOR, raised: true }
}

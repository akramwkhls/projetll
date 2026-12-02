import { describe, expect, it } from 'vitest'
import {
  AI_METADATA_SCORE_FLOOR,
  applyAiMetadataFloor,
  clampScore,
  computeVerdict,
  VERDICT_BANDS,
} from './verdict'

describe('verdict bands', () => {
  it.each([
    [0, 'real_photo'],
    [19, 'real_photo'],
    [20, 'likely_real'],
    [39, 'likely_real'],
    [40, 'inconclusive'],
    [59, 'inconclusive'],
    [60, 'likely_ai'],
    [79, 'likely_ai'],
    [80, 'ai_generated'],
    [100, 'ai_generated'],
  ])('maps %i to %s', (score, expected) => {
    expect(computeVerdict(score).key).toBe(expected)
  })

  it('covers every integer score exactly once', () => {
    const seen = new Set<string>()
    for (let score = 0; score <= 100; score += 1) {
      seen.add(computeVerdict(score).key)
    }
    expect([...seen].sort()).toEqual(VERDICT_BANDS.map((band) => band.key).sort())
  })

  it('rounds and clamps scores', () => {
    expect(clampScore(-12)).toBe(0)
    expect(clampScore(150)).toBe(100)
    expect(clampScore(79.4)).toBe(79)
    expect(clampScore(79.5)).toBe(80)
    expect(clampScore(Number.NaN)).toBe(0)
    expect(clampScore(Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('clamps input before choosing a verdict', () => {
    expect(computeVerdict(140).key).toBe('ai_generated')
    expect(computeVerdict(-40).key).toBe('real_photo')
  })
})

describe('AI metadata floor', () => {
  it('raises weak scores to 95 only when strong metadata exists', () => {
    expect(applyAiMetadataFloor(20, true)).toEqual({ score: AI_METADATA_SCORE_FLOOR, raised: true })
    expect(applyAiMetadataFloor(94, true)).toEqual({ score: 95, raised: true })
  })

  it('leaves already-high scores alone', () => {
    expect(applyAiMetadataFloor(95, true)).toEqual({ score: 95, raised: false })
    expect(applyAiMetadataFloor(99, true)).toEqual({ score: 99, raised: false })
  })

  it('does not raise without strong metadata', () => {
    expect(applyAiMetadataFloor(12, false)).toEqual({ score: 12, raised: false })
  })

  it('normalizes the score before applying the floor', () => {
    expect(applyAiMetadataFloor(121, true)).toEqual({ score: 100, raised: false })
    expect(applyAiMetadataFloor(-4, false)).toEqual({ score: 0, raised: false })
  })
})

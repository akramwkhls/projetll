import { useEffect, useState } from 'react'
import type { Confidence, VerdictKeyValue } from '../lib/analysis-schema'
import { VERDICT_BANDS } from '../lib/verdict'
import { CONFIDENCE_LABEL, VERDICT_TONE_STYLES } from './tone'
import { InfoIcon } from './icons'

interface GaugeProps {
  score: number
  verdictKey: VerdictKeyValue
  confidence: Confidence
}

export function Gauge({ score, verdictKey, confidence }: GaugeProps) {
  const [displayScore, setDisplayScore] = useState(0)
  const verdict = VERDICT_BANDS.find((band) => band.key === verdictKey) ?? VERDICT_BANDS[2]!
  const tone = VERDICT_TONE_STYLES[verdict.tone]

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayScore(score)
      return
    }

    let frame = 0
    const start = performance.now()
    const duration = 1000
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - progress) ** 3
      setDisplayScore(score * eased)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [score])

  const dashOffset = 100 - displayScore

  return (
    <div className="flex flex-col items-center">
      <div className="mb-1 flex items-center gap-1.5 self-start text-[10px] font-semibold uppercase tracking-[0.18em] text-mist-500">
        Estimated likelihood
        <InfoIcon className="h-3.5 w-3.5 text-mist-600" />
      </div>

      <div
        className={`relative w-full max-w-[280px] ${tone.stroke}`}
        role="img"
        aria-label={`Estimated AI-generation likelihood: ${score} percent. Verdict: ${verdict.label}. ${CONFIDENCE_LABEL[confidence]}.`}
      >
        <svg viewBox="0 0 240 148" className="w-full" aria-hidden="true">
          <path
            d="M 24 120 A 96 96 0 0 1 216 120"
            pathLength={100}
            fill="none"
            stroke="rgba(255,255,255,0.075)"
            strokeWidth={13}
            strokeLinecap="round"
          />
          <path
            d="M 24 120 A 96 96 0 0 1 216 120"
            pathLength={100}
            fill="none"
            stroke="currentColor"
            strokeWidth={13}
            strokeLinecap="round"
            strokeDasharray="100 100"
            strokeDashoffset={dashOffset}
            className="gauge-arc"
          />
          <line x1="24" y1="120" x2="30" y2="120" stroke="rgba(255,255,255,0.25)" strokeWidth="2" strokeLinecap="round" />
          <line x1="120" y1="24" x2="120" y2="30" stroke="rgba(255,255,255,0.18)" strokeWidth="2" strokeLinecap="round" />
          <line x1="210" y1="120" x2="216" y2="120" stroke="rgba(255,255,255,0.25)" strokeWidth="2" strokeLinecap="round" />

          <text
            x="120"
            y="108"
            textAnchor="middle"
            className="fill-mist-100"
            style={{ fontSize: 44, fontWeight: 600, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.04em' }}
          >
            {Math.round(displayScore)}
            <tspan style={{ fontSize: 18, fontWeight: 500 }}>%</tspan>
          </text>
          <text x="120" y="126" textAnchor="middle" className="fill-mist-500" style={{ fontSize: 8.5 }}>
            estimated, not measured
          </text>
          <text x="24" y="142" textAnchor="middle" className="fill-mist-600" style={{ fontSize: 8 }}>
            0
          </text>
          <text x="120" y="142" textAnchor="middle" className="fill-mist-600" style={{ fontSize: 8 }}>
            50
          </text>
          <text x="216" y="142" textAnchor="middle" className="fill-mist-600" style={{ fontSize: 8 }}>
            100
          </text>
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${tone.chip}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} aria-hidden="true" />
          {verdict.label}
        </span>
        <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-mist-400">
          {CONFIDENCE_LABEL[confidence]}
        </span>
      </div>

      <p className="mt-2 max-w-[280px] text-center text-xs leading-relaxed text-mist-500">
        {verdict.description}
      </p>
    </div>
  )
}

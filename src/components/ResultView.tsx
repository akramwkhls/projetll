import type { RefObject } from 'react'
import type { AnalysisResponse } from '../lib/analysis-schema'
import { Gauge } from './Gauge'
import { AiEvidenceList, AuthenticityEvidenceList } from './EvidenceList'
import { MetadataDetails } from './MetadataDetails'
import { AlertIcon, ArrowRightIcon, InfoIcon, RotateIcon, UploadIcon } from './icons'

const CONTENT_TYPE_LABEL: Record<AnalysisResponse['analysis']['content_type'], string> = {
  photograph: 'Photograph',
  illustration: 'Illustration',
  screenshot: 'Screenshot',
  meme: 'Meme / image macro',
  '3d_render': '3D render',
  mixed_or_unclear: 'Mixed or unclear',
}

interface ResultViewProps {
  result: AnalysisResponse
  headingRef: RefObject<HTMLHeadingElement | null>
  onRetry: () => void
  onReset: () => void
}

export function ResultView({ result, headingRef, onRetry, onReset }: ResultViewProps) {
  const { analysis, image, metadata, provider, timing_ms } = result

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-mint-400">
            Analysis complete
          </p>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="mt-1 scroll-mt-24 text-xl font-semibold tracking-tight text-mist-100 outline-none"
          >
            Estimated result
          </h2>
        </div>
        <p className="max-w-[190px] text-right font-mono text-[10px] leading-relaxed text-mist-600">
          {provider.name} · {provider.model}
          <br />
          {Math.max(0.1, timing_ms / 1000).toFixed(1)} s round trip
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)] sm:items-start">
        <div className="rounded-xl border border-white/[0.07] bg-black/20 p-4">
          <Gauge score={analysis.ai_probability} verdictKey={analysis.verdict} confidence={analysis.confidence} />
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2">
            <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-[0.16em] text-mist-500">Content type</p>
              <p className="mt-0.5 text-sm text-mist-100">{CONTENT_TYPE_LABEL[analysis.content_type]}</p>
            </div>
            <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
              <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-mist-500">
                Likely origin <InfoIcon className="h-3 w-3" />
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-mist-200">{analysis.likely_source}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-mist-100">Plain-English explanation</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-mist-300">{analysis.summary}</p>
          </div>

          {analysis.score_floor_applied ? (
            <div className="flex gap-2.5 rounded-lg border border-[#f5a742]/30 bg-[#f5a742]/[0.07] px-3.5 py-3">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#ffc774]" />
              <div>
                <p className="text-sm font-medium text-[#ffd79b]">Score raised by embedded metadata</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#e7c99c]">
                  The original file explicitly identifies an AI generator, so the server applied its 95%
                  minimum. File metadata can be altered or forged, so treat this as strong but not
                  conclusive evidence.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid gap-5 border-t border-white/[0.06] pt-5">
        <AiEvidenceList items={analysis.ai_indicators} />
        <AuthenticityEvidenceList items={analysis.authenticity_indicators} />
      </div>

      <MetadataDetails metadata={metadata} image={image} />

      <div className="flex flex-col gap-2 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-mist-100 transition hover:border-mint-400/40 hover:bg-mint-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400"
        >
          <RotateIcon className="h-4 w-4" />
          Retry analysis
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-mint-400 px-4 py-2.5 text-sm font-semibold text-lab-950 transition hover:bg-mint-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-300"
        >
          <UploadIcon className="h-4 w-4" />
          Analyze another image
          <ArrowRightIcon className="h-4 w-4" />
        </button>
        <p className="text-[11px] leading-relaxed text-mist-600 sm:ml-auto sm:max-w-[180px] sm:text-right">
          Retry sends one new AI request. Images are not stored by Verity.
        </p>
      </div>

      <div className="rounded-lg border border-white/[0.07] bg-white/[0.015] px-3.5 py-3">
        <p className="text-xs leading-relaxed text-mist-500">
          <span className="font-medium text-mist-300">Caveat:</span> AI images and edited real
          photographs can be misclassified. This percentage is an estimated likelihood from one model,
          not a forensic measurement, watermark check, or proof of origin.
        </p>
      </div>
    </div>
  )
}

import { useEffect, useState, type RefObject } from 'react'
import type { AnalysisResponse } from '../lib/analysis-schema'
import type { ClientToolError, ClientErrorCode } from '../lib/client/analyze-request'
import type { ConfigState, SelectedImage, ToolPhase } from '../hooks/useAnalyzer'
import { VERDICT_BANDS } from '../lib/verdict'
import { ResultView } from './ResultView'
import {
  AlertIcon,
  ArrowRightIcon,
  EyeIcon,
  FingerprintIcon,
  InfoIcon,
  RotateIcon,
  ScanIcon,
  ShieldIcon,
  SpinnerIcon,
} from './icons'

const ERROR_TITLES: Record<ClientErrorCode, string> = {
  client_invalid: 'This image could not be prepared',
  invalid_file: 'Unsupported image',
  unreadable_image: 'Image could not be read',
  file_too_large: 'Image is too large',
  invalid_request: 'Upload problem',
  not_configured: 'Analysis is not configured',
  unsupported_model: 'The model is not supported',
  auth_failed: 'Provider credentials were rejected',
  rate_limited: 'Too many requests',
  provider_rate_limit: 'Provider rate limit reached',
  busy: 'The server is busy',
  cross_origin_blocked: 'Request blocked',
  provider_rejected: 'The provider rejected the request',
  provider_unreachable: 'Could not reach the provider',
  provider_error: 'The provider returned an error',
  timeout: 'Analysis timed out',
  invalid_model_output: 'The AI response could not be used',
  invalid_response: 'The server response could not be used',
  network_error: 'Connection problem',
  internal_error: 'Server error',
}

const ANALYZING_MESSAGES = [
  'Inspecting faces, eyes, and fine facial structure…',
  'Checking hands, accessories, and object boundaries…',
  'Reading small text, logos, and background details…',
  'Weighing shadows, reflections, and scene consistency…',
  'Considering retouching, compression, and editing alternatives…',
  'Validating the structured result on the server…',
]

interface AnalysisPanelProps {
  phase: ToolPhase
  selected: SelectedImage | null
  result: AnalysisResponse | null
  error: ClientToolError | null
  configState: ConfigState
  canAnalyze: boolean
  headingRef: RefObject<HTMLHeadingElement | null>
  onAnalyze: () => void
  onReset: () => void
}

export function AnalysisPanel({
  phase,
  selected,
  result,
  error,
  configState,
  canAnalyze,
  headingRef,
  onAnalyze,
  onReset,
}: AnalysisPanelProps) {
  if (phase === 'success' && result) {
    return (
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-4 sm:p-5">
        <ResultView
          result={result}
          headingRef={headingRef}
          onRetry={onAnalyze}
          onReset={onReset}
        />
      </div>
    )
  }

  if (phase === 'analyzing') {
    return <AnalyzingState configState={configState} headingRef={headingRef} />
  }

  if (phase === 'error' && error) {
    return (
      <ErrorState
        error={error}
        hasPreparedImage={Boolean(selected?.prepared)}
        canRetry={error.retryable && Boolean(selected?.prepared)}
        configRelated={
          error.code === 'not_configured' ||
          error.code === 'unsupported_model' ||
          error.code === 'auth_failed'
        }
        onRetry={onAnalyze}
        onReset={onReset}
        headingRef={headingRef}
      />
    )
  }

  if (phase === 'preparing') {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.015] p-6 text-center">
        <SpinnerIcon className="h-7 w-7 text-mint-300" />
        <p className="mt-4 text-sm font-medium text-mist-200">Preparing the image in your browser</p>
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-mist-500">
          Large images are resized to a maximum side of 2560 pixels before upload. The original file is
          kept for metadata inspection.
        </p>
      </div>
    )
  }

  if (phase === 'ready' && selected) {
    return <ReadyState selected={selected} configState={configState} canAnalyze={canAnalyze} />
  }

  return <IdleGuide />
}

function IdleGuide() {
  return (
    <div className="flex min-h-[420px] flex-col rounded-xl border border-white/[0.07] bg-white/[0.015] p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-mint-400">
        The readout
      </p>
      <h2 className="mt-1 text-lg font-semibold tracking-tight text-mist-100">
        What Verity examines
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-mist-400">
        The analysis looks for specific, visible evidence — and for signs that point the other way.
      </p>

      <ul className="mt-5 grid gap-2.5">
        {[
          {
            icon: EyeIcon,
            title: 'Faces and eyes',
            text: 'Pupils, catchlights, teeth, ears, hair borders, and skin texture.',
          },
          {
            icon: ScanIcon,
            title: 'Hands and objects',
            text: 'Fingers, jewelry, straps, clothing patterns, and object boundaries.',
          },
          {
            icon: FingerprintIcon,
            title: 'Text and logos',
            text: 'Small signage, brand marks, labels, and repeated letterforms.',
          },
          {
            icon: ShieldIcon,
            title: 'Light and metadata',
            text: 'Shadows, reflections, camera EXIF, editor tags, and C2PA markers.',
          },
        ].map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3 rounded-lg border border-white/[0.05] bg-black/15 px-3 py-2.5">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-mint-400/80" />
            <div>
              <p className="text-sm font-medium text-mist-200">{title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-mist-500">{text}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-5 border-t border-white/[0.06] pt-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mist-500">
          Verdict scale
        </p>
        <dl className="mt-2 space-y-1.5">
          {VERDICT_BANDS.map((band) => (
            <div key={band.key} className="flex items-baseline gap-3 text-xs">
              <dt className="w-16 shrink-0 font-mono text-[10px] text-mist-500">
                {band.minScore}–{band.maxScore}
              </dt>
              <dd className="text-mist-300">{band.label}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-auto flex gap-2.5 rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5 pt-3">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-mist-500" />
        <p className="text-[11px] leading-relaxed text-mist-500">
          Illustrations, screenshots, memes, and 3D renders are common. Non-photographic content is not
          automatically AI-generated, and no detector is scientifically validated.
        </p>
      </div>
    </div>
  )
}

function ReadyState({
  selected,
  configState,
  canAnalyze,
}: {
  selected: SelectedImage
  configState: ConfigState
  canAnalyze: boolean
}) {
  const prepared = selected.prepared
  return (
    <div className="flex min-h-[420px] flex-col rounded-xl border border-white/[0.07] bg-white/[0.015] p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-mint-400">Ready</p>
      <h2 className="mt-1 text-lg font-semibold tracking-tight text-mist-100">Image prepared</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-mist-400">
        Nothing has been sent yet. Use <span className="text-mist-200">Analyze image</span> to start one
        AI vision request.
      </p>

      <ol className="mt-5 space-y-3">
        {[
          'The browser resizes oversized images to 2560 px and keeps a copy of the original.',
          'The server validates the real file bytes, reads metadata, and applies size limits.',
          'The configured vision model inspects the prepared image and returns structured JSON.',
          'The server validates that JSON, applies the metadata floor, and computes the verdict.',
        ].map((step, index) => (
          <li key={step} className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] font-mono text-[10px] text-mint-300">
              {index + 1}
            </span>
            <p className="pt-0.5 text-xs leading-relaxed text-mist-400">{step}</p>
          </li>
        ))}
      </ol>

      <div className="mt-5 rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5">
        <p className="text-[10px] uppercase tracking-wide text-mist-500">Model</p>
        <p className="mt-0.5 break-words font-mono text-xs text-mist-300">
          {configState.status === 'ready' && configState.config.configured
            ? `${configState.config.provider} · ${configState.config.model}`
            : configState.status === 'failed'
              ? 'Server configuration could not be verified'
              : 'Checking configuration…'}
        </p>
      </div>

      <div className="mt-auto pt-4">
        <div className="flex gap-2.5 rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5">
          <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-mint-400/80" />
          <p className="text-[11px] leading-relaxed text-mist-500">
            The original file and a downscaled JPEG are sent to the Verity server. The server sends
            the prepared JPEG plus a curated metadata summary (camera make and model, software,
            capture date, generator markers, C2PA status) to the AI provider. GPS coordinates are
            withheld, and uploads are not persisted.
          </p>
        </div>
        {!canAnalyze ? (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#e7c99c]">
            <AlertIcon className="h-3.5 w-3.5" /> Analysis is unavailable until the server configuration
            is fixed.
          </p>
        ) : null}
        <p className="mt-2 text-center text-[11px] text-mist-600">
          Prepared at {prepared?.width ?? 0} × {prepared?.height ?? 0} px
        </p>
      </div>
    </div>
  )
}

function AnalyzingState({
  configState,
  headingRef,
}: {
  configState: ConfigState
  headingRef: RefObject<HTMLHeadingElement | null>
}) {
  const [messageIndex, setMessageIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((current) => (current + 1) % ANALYZING_MESSAGES.length)
    }, 3200)
    return () => clearInterval(interval)
  }, [])

  return (
    <div
      className="flex min-h-[420px] flex-col rounded-xl border border-white/[0.07] bg-white/[0.015] p-5"
      role="status"
      aria-live="polite"
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-mint-400">Working</p>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mt-1 scroll-mt-24 text-lg font-semibold tracking-tight text-mist-100 outline-none"
      >
        Analyzing the image
      </h2>

      <div className="mt-8 flex flex-1 flex-col items-center justify-center text-center">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-mint-400/20" />
          <span className="absolute inset-3 rounded-full border border-mint-400/10" />
          <span className="absolute inset-0 animate-ping rounded-full border border-mint-400/10" />
          <ScanIcon className="h-11 w-11 text-mint-300" />
        </div>

        <p className="mt-6 text-sm font-medium text-mist-200">Analysis in progress</p>
        <p className="mt-2 min-h-[2.5rem] max-w-xs text-xs leading-relaxed text-mist-500" aria-hidden="true">
          {ANALYZING_MESSAGES[messageIndex]}
        </p>

        <div className="mt-5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/[0.06]">
          <div className="indeterminate-bar h-full w-1/3 rounded-full bg-mint-400/80" />
        </div>

        <p className="mt-4 max-w-xs text-[11px] leading-relaxed text-mist-600">
          {configState.status === 'ready' && configState.config.configured
            ? `${configState.config.provider} · ${configState.config.model}`
            : 'A server-side vision model is reviewing the image.'}
        </p>
      </div>

      <p className="mt-6 rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5 text-[11px] leading-relaxed text-mist-500">
        The model is asked to cite only visible evidence and to weigh editing, compression, and
        retouching as alternative explanations. You can replace the image to cancel this request.
      </p>
    </div>
  )
}

function ErrorState({
  error,
  hasPreparedImage,
  canRetry,
  configRelated,
  onRetry,
  onReset,
  headingRef,
}: {
  error: ClientToolError
  hasPreparedImage: boolean
  canRetry: boolean
  configRelated: boolean
  onRetry: () => void
  onReset: () => void
  headingRef: RefObject<HTMLHeadingElement | null>
}) {
  return (
    <div
      className="flex min-h-[420px] flex-col rounded-xl border border-[#ff6b6b]/20 bg-[#ff6b6b]/[0.035] p-5"
      role="alert"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#ff6b6b]/25 bg-[#ff6b6b]/10 text-[#ffb4b4]">
        <AlertIcon className="h-5 w-5" />
      </div>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mt-4 scroll-mt-24 text-lg font-semibold tracking-tight text-mist-100 outline-none"
      >
        {ERROR_TITLES[error.code]}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-mist-300">{error.message}</p>

      {configRelated ? (
        <p className="mt-3 rounded-lg border border-[#f5a742]/20 bg-[#f5a742]/[0.06] px-3 py-2 text-xs leading-relaxed text-[#e7c99c]">
          This is a server configuration issue, not an image problem. Update the environment variables
          and restart the server.
        </p>
      ) : null}

      {error.code === 'rate_limited' || error.code === 'provider_rate_limit' ? (
        <p className="mt-3 text-xs leading-relaxed text-mist-500">
          No retry happens automatically. Use the retry button only when you want to send another
          request.
        </p>
      ) : null}

      <div className="mt-auto flex flex-col gap-2 border-t border-white/[0.06] pt-4 sm:flex-row">
        {canRetry && hasPreparedImage ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-mint-400 px-4 py-2.5 text-sm font-semibold text-lab-950 transition hover:bg-mint-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-300"
            data-testid="retry-button"
          >
            <RotateIcon className="h-4 w-4" /> Try again
          </button>
        ) : null}
        <button
          type="button"
          onClick={onReset}
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-mist-100 transition hover:border-white/20 hover:bg-white/[0.07]"
        >
          {hasPreparedImage ? 'Analyze another image' : 'Start over'}
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-mist-600">
        Retry sends one new request when you choose it. Failed uploads are not retried automatically.
      </p>
    </div>
  )
}

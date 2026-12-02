import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, type ReactNode } from 'react'
import { AnalysisPanel } from '../components/AnalysisPanel'
import { ConfigBanner } from '../components/ConfigBanner'
import { UploadPanel } from '../components/UploadPanel'
import { AlertIcon, BrandMark, CameraIcon, FingerprintIcon, ShieldIcon } from '../components/icons'
import { useAnalyzer } from '../hooks/useAnalyzer'
import { ACCEPTED_IMAGE_TYPES } from '../lib/image-format'
import { VERDICT_BANDS } from '../lib/verdict'

export const Route = createFileRoute('/')({
  component: HomePage,
})

const STATUS_VIEW = {
  verified: { label: 'Model verified', dot: 'bg-mint-400' },
  unverified: { label: 'Model unverified', dot: 'bg-[#f5a742]' },
  needs_config: { label: 'Needs configuration', dot: 'bg-[#f5a742]' },
  checking: { label: 'Checking configuration', dot: 'bg-mist-500' },
  unreachable: { label: 'Configuration unverified', dot: 'bg-[#f5a742]' },
} as const

function HomePage() {
  const {
    phase,
    selected,
    result,
    error,
    configState,
    configBlocker,
    canAnalyze,
    selectFile,
    analyze,
    reset,
    refreshConfig,
  } = useAnalyzer()

  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const target = event.target as HTMLElement | null
      if (target?.isContentEditable || target instanceof HTMLTextAreaElement) return
      if (target instanceof HTMLInputElement && target.type === 'text') return
      const file = imageFromClipboard(event.clipboardData)
      if (!file) return
      event.preventDefault()
      selectFile(file)
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [selectFile])

  useEffect(() => {
    if (phase !== 'success' && phase !== 'error') return
    const timer = window.setTimeout(() => headingRef.current?.focus(), 80)
    return () => window.clearTimeout(timer)
  }, [phase])

  const statusKey =
    configState.status === 'loading'
      ? 'checking'
      : configState.status === 'failed'
        ? 'unreachable'
        : !configState.config.capability.usable
          ? 'needs_config'
          : configState.config.capability.state === 'verified'
            ? 'verified'
            : 'unverified'
  const status = STATUS_VIEW[statusKey]

  const verdictLabel =
    result && (VERDICT_BANDS.find((band) => band.key === result.analysis.verdict)?.label ?? '')
  const announcement =
    phase === 'analyzing'
      ? 'Analysis started. The image is being reviewed by the configured vision model.'
      : phase === 'success' && result
        ? `Analysis complete. Estimated ${result.analysis.ai_probability} percent likelihood of being AI-generated. Verdict: ${verdictLabel}.`
        : ''

  const limits = configState.status === 'ready' ? configState.config.limits : null
  const rateLimitMinutes = limits ? Math.round(limits.rate_limit_window_seconds / 60) : null

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#tool"
        className="sr-only rounded-md bg-mint-400 px-3 py-2 text-sm font-semibold text-lab-950 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
      >
        Skip to the tool
      </a>

      <header className="border-b border-white/[0.06]">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandMark className="h-9 w-9 text-mint-400" />
            <div>
              <p className="text-base font-semibold tracking-[0.14em] text-mist-100">VERITY</p>
              <p className="-mt-0.5 text-[11px] tracking-wide text-mist-500">Image forensics assistant</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="#method"
              className="hidden text-xs text-mist-400 transition hover:text-mist-100 sm:block"
            >
              Method &amp; limits
            </a>
            <div
              className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5"
              title={
                configState.status === 'ready' && configState.config.configured
                  ? `${configState.config.provider} · ${configState.config.model}`
                  : undefined
              }
            >
              <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} aria-hidden="true" />
              <span className="text-[11px] font-medium text-mist-300">{status.label}</span>
            </div>
          </div>
        </div>
      </header>

      <main
        id="tool"
        className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-7 sm:px-6 lg:px-8"
      >
        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-mint-400">
              Estimate, not proof
            </p>
            <h1 className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-mist-100 sm:text-[1.75rem] sm:leading-tight">
              Is this image AI-generated?
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist-400">
              Upload a photo, illustration, screenshot, or meme. Verity asks a vision model to weigh
              visible evidence alongside the file&apos;s own metadata, then reports an estimated
              likelihood.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2">
            <AlertIcon className="h-4 w-4 text-[#ffc774]" />
            <p className="max-w-[250px] text-[11px] leading-relaxed text-mist-400">
              No detector is scientifically validated. AI images and edited real photos can be
              misclassified.
            </p>
          </div>
        </div>

        <ConfigBanner configState={configState} onRefresh={refreshConfig} />

        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <section aria-label="Upload and preview" className="min-w-0">
            <UploadPanel
              selected={selected}
              phase={phase}
              canAnalyze={canAnalyze}
              configBlocker={configBlocker}
              onFile={(file) => void selectFile(file)}
              onAnalyze={() => void analyze()}
              onReset={reset}
            />
          </section>

          <section aria-label="Analysis and results" className="min-w-0">
            <AnalysisPanel
              phase={phase}
              selected={selected}
              result={result}
              error={error}
              configState={configState}
              canAnalyze={canAnalyze}
              headingRef={headingRef}
              onAnalyze={() => void analyze()}
              onReset={reset}
            />
          </section>
        </div>

        <section id="method" className="mt-12 scroll-mt-8 border-t border-white/[0.06] pt-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-mint-400">
                Method &amp; limits
              </p>
              <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-mist-100">
                How the estimate is produced
              </h2>
            </div>
            {limits && rateLimitMinutes ? (
              <p className="text-[11px] text-mist-600">
                Up to {limits.rate_limit_max} analyses per {rateLimitMinutes} minutes per client
              </p>
            ) : null}
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <MethodCard
              icon={CameraIcon}
              title="Evidence the model can see"
              body="The prepared image is inspected for faces, eyes, teeth, ears, hair, hands, accessories, clothing patterns, small text, logos, boundaries, shadows, and reflections. Low detail on hands or text is not treated as proof either way."
            />
            <MethodCard
              icon={FingerprintIcon}
              title="Metadata is separate"
              body="The original bytes are parsed before any resize for camera EXIF, editing-software tags, supported generator markers, and C2PA markers. Explicit AI metadata sets a 95% minimum in server code, but metadata can be forged. Missing metadata is weak evidence, and camera EXIF never forces a low score."
            />
            <MethodCard
              icon={ShieldIcon}
              title="Verdicts are computed in code"
              body="The model returns a probability, confidence, explanation, and evidence lists. Fixed bands in app code turn that probability into the verdict label. The percentage is an estimated likelihood from one model — not a measured probability, watermark check, or proof of origin."
            />
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-4">
              <h3 className="text-sm font-semibold text-mist-100">Privacy behavior</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-mist-400">
                Images and a curated metadata summary are sent to the configured AI provider for
                analysis. Verity does not persist uploads and does not log image bytes, base64
                payloads, or sensitive metadata. GPS coordinates are never forwarded to the model.
                API keys exist only in server-side environment variables.
              </p>
            </div>
            <div className="rounded-xl border border-[#ff6b6b]/20 bg-[#ff6b6b]/[0.03] p-4">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#ffb4b4]">
                <AlertIcon className="h-4 w-4" /> What this cannot tell you
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-mist-400">
                It cannot reliably separate a heavily edited real photograph from a generated one, read
                invisible watermarks, verify C2PA signatures, or prove who made an image. Non-photographic
                content such as illustrations and screenshots is not automatically AI-generated.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06]">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-[11px] leading-relaxed text-mist-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>Verity · AI-image estimation for investigative use, not evidence.</p>
          <p className="max-w-xl sm:text-right">
            Images and curated metadata go to your configured provider under that provider&apos;s
            terms. Rates and costs depend on the provider and model.
          </p>
        </div>
      </footer>
    </div>
  )
}

function MethodCard({
  icon: Icon,
  title,
  body,
}: {
  icon: (props: { className?: string }) => ReactNode
  title: string
  body: string
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-4">
      <Icon className="h-5 w-5 text-mint-400/80" />
      <h3 className="mt-2.5 text-sm font-semibold text-mist-100">{title}</h3>
      <p className="mt-1.5 text-xs leading-relaxed text-mist-400">{body}</p>
    </div>
  )
}

function imageFromClipboard(data: DataTransfer | null): File | null {
  if (!data) return null

  for (const file of Array.from(data.files)) {
    if (
      (ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type) ||
      /\.(jpe?g|png|webp|gif)$/i.test(file.name)
    ) {
      return file
    }
  }

  for (const item of Array.from(data.items)) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) return file
    }
  }

  return null
}

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import type { SelectedImage, ToolPhase } from '../hooks/useAnalyzer'
import { formatBytes, formatDimensions } from '../lib/format'
import { ACCEPTED_IMAGE_TYPES, MAX_ORIGINAL_BYTES } from '../lib/image-format'
import { ScanIcon, SparkIcon, SpinnerIcon, UploadIcon } from './icons'

interface UploadPanelProps {
  selected: SelectedImage | null
  phase: ToolPhase
  canAnalyze: boolean
  configBlocker: string | null
  onFile: (file: File) => void
  onAnalyze: () => void
  onReset: () => void
}

export function UploadPanel({
  selected,
  phase,
  canAnalyze,
  configBlocker,
  onFile,
  onAnalyze,
  onReset,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)
  const [previewBroken, setPreviewBroken] = useState(false)
  const dragDepth = useRef(0)

  useEffect(() => {
    setPreviewBroken(false)
  }, [selected?.previewUrl])

  function openPicker() {
    inputRef.current?.click()
  }

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onFile(file)
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    dragDepth.current = 0
    setDragActive(false)
    const file = event.dataTransfer.files?.[0]
    if (file) onFile(file)
  }

  function handleDragEnter(event: DragEvent) {
    event.preventDefault()
    dragDepth.current += 1
    setDragActive(true)
  }

  function handleDragLeave(event: DragEvent) {
    event.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragActive(false)
  }

  const analyzing = phase === 'analyzing'
  const preparing = phase === 'preparing'

  return (
    <div
      className={`relative flex min-h-[420px] flex-col rounded-xl border border-white/[0.07] bg-black/20 transition ${
        dragActive ? 'ring-2 ring-mint-400/60' : ''
      }`}
      onDragEnter={handleDragEnter}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-testid="dropzone"
    >
      <input
        ref={inputRef}
        type="file"
        accept={`${ACCEPTED_IMAGE_TYPES.join(',')},.jpg,.jpeg,.png,.webp,.gif`}
        className="sr-only"
        onChange={handleInput}
        aria-label="Choose an image file"
        data-testid="file-input"
      />

      {!selected ? (
        <>
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
            <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-2xl border border-mint-400/20 bg-mint-400/[0.06] text-mint-300">
              <ScanIcon className="h-9 w-9" />
              <span className="absolute inset-0 rounded-2xl border border-mint-400/10" />
            </div>

            <h2 className="text-lg font-semibold tracking-tight text-mist-100">
              Drop an image to examine
            </h2>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-mist-400">
              Faces, hands, text, boundaries, light, and file metadata are checked for mixed signals.
            </p>

            <button
              type="button"
              onClick={openPicker}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-mint-400 px-4 py-2.5 text-sm font-semibold text-lab-950 transition hover:bg-mint-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-300"
            >
              <UploadIcon className="h-4 w-4" />
              Choose an image
            </button>

            <p className="mt-3 text-xs text-mist-500">
              or press <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px]">Ctrl</kbd>
              {' / '}
              <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px]">⌘</kbd>
              {' + '}
              <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px]">V</kbd>{' '}
              to paste
            </p>
          </div>

          <div className="border-t border-white/[0.06] px-5 py-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-mist-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-mint-400/80" />
                JPG · PNG · WebP · GIF
              </span>
              <span>Up to {Math.round(MAX_ORIGINAL_BYTES / (1024 * 1024))} MB</span>
              <span>Animated GIF: first frame only</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-mist-600">
              Images and a curated metadata summary are sent to the configured AI provider for
              analysis. Verity does not store uploads, and GPS coordinates are not forwarded.
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] uppercase tracking-wide text-mist-400">
                <span className="h-1 w-1 rounded-full bg-mint-400" />
                {selected.prepared ? 'Ready' : preparing ? 'Preparing' : 'Unreadable'}
              </span>
              <span className="truncate text-xs text-mist-500" title={selected.file.name}>
                {selected.file.name || 'Uploaded image'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={openPicker}
                className="rounded-md border border-white/10 px-2.5 py-1 text-[11px] font-medium text-mist-300 transition hover:border-white/20 hover:text-mist-100"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={onReset}
                className="rounded-md px-2 py-1 text-[11px] text-mist-500 transition hover:text-mist-200"
              >
                Remove
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#080b0a] p-3">
            {previewBroken ? (
              <div className="flex h-64 max-h-[52vh] w-full items-center justify-center rounded-lg border border-dashed border-white/10 text-sm text-mist-500">
                Preview unavailable. The file may be unreadable.
              </div>
            ) : (
              <img
                src={selected.previewUrl}
                alt="Preview of the uploaded image"
                className="max-h-[52vh] w-auto max-w-full rounded-lg object-contain shadow-2xl shadow-black/40"
                onError={() => setPreviewBroken(true)}
                data-testid="image-preview"
              />
            )}

            {analyzing ? (
              <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg bg-lab-950/20">
                <div className="scan-line absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-mint-400/20 to-transparent" />
                <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-md border border-mint-400/25 bg-lab-950/80 px-2.5 py-1.5 backdrop-blur">
                  <SpinnerIcon className="h-3.5 w-3.5 text-mint-300" />
                  <span className="text-[11px] font-medium text-mint-200">Examining visual evidence</span>
                </div>
              </div>
            ) : null}

            {preparing ? (
              <div className="absolute inset-0 flex items-center justify-center bg-lab-950/60 backdrop-blur-sm">
                <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-lab-900/90 px-3 py-2 text-xs text-mist-200">
                  <SpinnerIcon className="h-4 w-4 text-mint-300" />
                  Preparing image in your browser…
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-3 border-t border-white/[0.06] px-4 py-4">
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-mist-500">
              <span>{formatBytes(selected.file.size)}</span>
              {selected.prepared ? (
                <>
                  <span>
                    {formatDimensions(selected.prepared.originalWidth, selected.prepared.originalHeight)}
                  </span>
                  {selected.prepared.downscaled ? (
                    <span className="text-mint-500">
                      resized to {formatDimensions(selected.prepared.width, selected.prepared.height)}
                    </span>
                  ) : null}
                </>
              ) : null}
            </div>

            {selected.prepared?.animated ? (
              <p className="rounded-md border border-[#8da4bd]/20 bg-[#8da4bd]/[0.06] px-2.5 py-2 text-[11px] leading-relaxed text-[#d1dbe7]">
                Animated {selected.prepared.format === 'gif' ? 'GIF' : 'image'} — only the first frame
                is analyzed.
              </p>
            ) : null}

            <button
              type="button"
              onClick={onAnalyze}
              disabled={!canAnalyze || analyzing}
              title={configBlocker ?? undefined}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-mint-400 px-4 py-3 text-sm font-semibold text-lab-950 transition hover:bg-mint-300 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-mist-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-300"
              data-testid="analyze-button"
            >
              {analyzing ? (
                <>
                  <SpinnerIcon className="h-4 w-4" /> Analyzing image…
                </>
              ) : preparing ? (
                <>
                  <SpinnerIcon className="h-4 w-4" /> Preparing image…
                </>
              ) : (
                <>
                  <SparkIcon className="h-4 w-4" /> Analyze image
                </>
              )}
            </button>

            <p className="text-center text-[11px] leading-relaxed text-mist-600">
              {configBlocker
                ? 'Analysis is unavailable until the server configuration is fixed.'
                : 'This runs one AI vision request on the server and usually takes 10–40 seconds.'}
            </p>
          </div>
        </>
      )}

      {dragActive ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl border-2 border-dashed border-mint-400/70 bg-lab-950/85">
          <div className="flex flex-col items-center gap-2 text-mint-200">
            <UploadIcon className="h-8 w-8" />
            <span className="text-sm font-semibold">Drop to {selected ? 'replace' : 'analyze'}</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}

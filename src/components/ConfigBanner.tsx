import type { ConfigState } from '../hooks/useAnalyzer'
import { AlertIcon, RotateIcon } from './icons'

interface ConfigBannerProps {
  configState: ConfigState
  onRefresh: () => void
}

export function ConfigBanner({ configState, onRefresh }: ConfigBannerProps) {
  if (configState.status === 'loading') return null
  if (configState.status === 'ready' && configState.config.capability.usable) return null

  if (configState.status === 'failed') {
    return (
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-[#f5a742]/25 bg-[#f5a742]/[0.06] p-4 sm:flex-row sm:items-start">
        <AlertIcon className="h-5 w-5 shrink-0 text-[#ffc774]" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#ffd79b]">Could not verify the server configuration</p>
          <p className="mt-1 text-sm leading-relaxed text-[#e7c99c]">{configState.message}</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#f5a742]/30 px-3 py-1.5 text-xs font-medium text-[#ffd79b] hover:bg-[#f5a742]/10"
        >
          <RotateIcon className="h-3.5 w-3.5" /> Check again
        </button>
      </div>
    )
  }

  const config = configState.config
  const capability = config.capability
  const heading =
    capability.state === 'auth_failed'
      ? 'Provider credentials were rejected'
      : capability.state === 'unsupported'
        ? 'The configured model is not supported'
        : capability.state === 'unverified'
          ? 'Model capabilities could not be verified'
          : 'Analysis is not configured'

  return (
    <div
      role="alert"
      className="mb-5 flex flex-col gap-3 rounded-xl border border-[#f5a742]/25 bg-[#f5a742]/[0.06] p-4 sm:flex-row sm:items-start"
    >
      <AlertIcon className="h-5 w-5 shrink-0 text-[#ffc774]" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#ffd79b]">{heading}</p>
        <p className="mt-1 text-sm leading-relaxed text-[#e7c99c]">{capability.message}</p>
        {config.missing.length > 0 ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#e7c99c]">Missing:</span>
            {config.missing.map((name) => (
              <code
                key={name}
                className="rounded border border-white/10 bg-black/25 px-1.5 py-0.5 font-mono text-[11px] text-[#ffd79b]"
              >
                {name}
              </code>
            ))}
          </div>
        ) : null}
        <p className="mt-2 text-xs leading-relaxed text-[#c9ad85]">
          Configuration lives in server-side environment variables. Copy <code>.env.example</code> to{' '}
          <code>.env</code>, add provider credentials, and restart the server. No analysis is run and no
          mock result is shown while configuration is missing.
        </p>
      </div>
      <button
        type="button"
        onClick={onRefresh}
        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#f5a742]/30 px-3 py-1.5 text-xs font-medium text-[#ffd79b] hover:bg-[#f5a742]/10"
      >
        <RotateIcon className="h-3.5 w-3.5" /> Check again
      </button>
    </div>
  )
}

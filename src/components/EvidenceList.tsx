import type { AiIndicator, AuthenticityIndicator } from '../lib/analysis-schema'
import { SEVERITY_STYLES } from './tone'
import { CheckIcon, ScanIcon } from './icons'

export function AiEvidenceList({ items }: { items: AiIndicator[] }) {
  return (
    <section aria-labelledby="ai-evidence-heading">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3
          id="ai-evidence-heading"
          className="flex items-center gap-2 text-sm font-semibold text-mist-100"
        >
          <ScanIcon className="h-4 w-4 text-[#ff9a9a]" />
          Signs suggesting AI
        </h3>
        <span className="font-mono text-[11px] text-mist-500">
          {items.length} {items.length === 1 ? 'signal' : 'signals'}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-white/10 bg-white/[0.015] px-3.5 py-3 text-sm leading-relaxed text-mist-500">
          The model did not flag specific AI artifacts. Absence of visible artifacts does not prove
          authenticity.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const severity = SEVERITY_STYLES[item.severity]
            return (
              <li
                key={`${item.title}-${item.area}`}
                className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3.5 py-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="text-sm font-medium text-mist-100">{item.title}</h4>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${severity.chip}`}
                  >
                    <span className={`h-1 w-1 rounded-full ${severity.dot}`} aria-hidden="true" />
                    {severity.label}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-mist-400">{item.detail}</p>
                <p className="mt-2 font-mono text-[11px] text-mist-600">
                  <span className="text-mist-500">Region:</span> {item.area}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export function AuthenticityEvidenceList({ items }: { items: AuthenticityIndicator[] }) {
  return (
    <section aria-labelledby="authenticity-heading">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3
          id="authenticity-heading"
          className="flex items-center gap-2 text-sm font-semibold text-mist-100"
        >
          <CheckIcon className="h-4 w-4 text-[#8cf0a8]" />
          Signs supporting authenticity
        </h3>
        <span className="font-mono text-[11px] text-mist-500">
          {items.length} {items.length === 1 ? 'signal' : 'signals'}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-white/10 bg-white/[0.015] px-3.5 py-3 text-sm leading-relaxed text-mist-500">
          No specific camera-like evidence was identified. Compression, editing, or low resolution can
          hide useful detail.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.title}
              className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3.5 py-3"
            >
              <h4 className="text-sm font-medium text-mist-100">{item.title}</h4>
              <p className="mt-1.5 text-sm leading-relaxed text-mist-400">{item.detail}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

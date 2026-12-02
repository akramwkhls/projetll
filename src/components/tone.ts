import type { Severity } from '../lib/analysis-schema'
import type { VerdictTone } from '../lib/verdict'

export const VERDICT_TONE_STYLES: Record<
  VerdictTone,
  { text: string; chip: string; stroke: string; dot: string }
> = {
  critical: {
    text: 'text-[#ff9a9a]',
    chip: 'border-[#ff6b6b]/35 bg-[#ff6b6b]/10 text-[#ffb4b4]',
    stroke: 'text-[#ff6b6b]',
    dot: 'bg-[#ff6b6b]',
  },
  warning: {
    text: 'text-[#ffc774]',
    chip: 'border-[#f5a742]/35 bg-[#f5a742]/10 text-[#ffd79b]',
    stroke: 'text-[#f5a742]',
    dot: 'bg-[#f5a742]',
  },
  neutral: {
    text: 'text-[#bcc9da]',
    chip: 'border-[#8da4bd]/30 bg-[#8da4bd]/10 text-[#d1dbe7]',
    stroke: 'text-[#8da4bd]',
    dot: 'bg-[#8da4bd]',
  },
  positive: {
    text: 'text-[#83e3c0]',
    chip: 'border-[#4fcfa1]/35 bg-[#4fcfa1]/10 text-[#a9f0d6]',
    stroke: 'text-[#4fcfa1]',
    dot: 'bg-[#4fcfa1]',
  },
  affirmative: {
    text: 'text-[#8cf0a8]',
    chip: 'border-[#5fe3a1]/35 bg-[#5fe3a1]/10 text-[#b8f7c8]',
    stroke: 'text-[#5fe3a1]',
    dot: 'bg-[#5fe3a1]',
  },
}

export const SEVERITY_STYLES: Record<Severity, { label: string; chip: string; dot: string }> = {
  high: {
    label: 'High',
    chip: 'border-[#ff6b6b]/30 bg-[#ff6b6b]/10 text-[#ffb4b4]',
    dot: 'bg-[#ff6b6b]',
  },
  medium: {
    label: 'Medium',
    chip: 'border-[#f5a742]/30 bg-[#f5a742]/10 text-[#ffd79b]',
    dot: 'bg-[#f5a742]',
  },
  low: {
    label: 'Low',
    chip: 'border-[#8da4bd]/30 bg-[#8da4bd]/10 text-[#d1dbe7]',
    dot: 'bg-[#8da4bd]',
  },
}

export const CONFIDENCE_LABEL: Record<'low' | 'medium' | 'high', string> = {
  low: 'Low confidence',
  medium: 'Medium confidence',
  high: 'High confidence',
}

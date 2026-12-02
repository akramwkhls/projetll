import { useCallback, useEffect, useRef, useState } from 'react'
import {
  publicConfigSchema,
  type AnalysisResponse,
  type PublicConfig,
} from '../lib/analysis-schema'
import { AnalysisRequestError, postAnalysis, type ClientToolError } from '../lib/client/analyze-request'
import {
  PreparationError,
  prepareImageFile,
  type ClientPreparedImage,
} from '../lib/client/prepare-image'

export type ToolPhase = 'idle' | 'preparing' | 'ready' | 'analyzing' | 'success' | 'error'

export interface SelectedImage {
  file: File
  previewUrl: string
  prepared: ClientPreparedImage | null
}

export type ConfigState =
  | { status: 'loading' }
  | { status: 'ready'; config: PublicConfig }
  | { status: 'failed'; message: string }

const CLIENT_TIMEOUT_MS = 200_000

export function useAnalyzer() {
  const [phase, setPhase] = useState<ToolPhase>('idle')
  const [selected, setSelected] = useState<SelectedImage | null>(null)
  const [result, setResult] = useState<AnalysisResponse | null>(null)
  const [error, setError] = useState<ClientToolError | null>(null)
  const [configState, setConfigState] = useState<ConfigState>({ status: 'loading' })

  const runIdRef = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const selectedRef = useRef<SelectedImage | null>(null)
  const configAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    selectedRef.current = selected
  }, [selected])

  const loadConfig = useCallback(async () => {
    configAbortRef.current?.abort()
    const controller = new AbortController()
    configAbortRef.current = controller

    setConfigState((current) => (current.status === 'ready' ? current : { status: 'loading' }))
    try {
      const response = await fetch('/api/config', {
        headers: { accept: 'application/json' },
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('config request failed')
      const parsed = publicConfigSchema.safeParse(await response.json())
      if (!parsed.success) throw new Error('config response was invalid')
      setConfigState({ status: 'ready', config: parsed.data })
    } catch {
      if (controller.signal.aborted) return
      setConfigState({
        status: 'failed',
        message: 'Could not verify the server configuration. You can still try an analysis.',
      })
    }
  }, [])

  useEffect(() => {
    void loadConfig()
    return () => {
      configAbortRef.current?.abort()
      abortRef.current?.abort()
      runIdRef.current += 1
      if (selectedRef.current) URL.revokeObjectURL(selectedRef.current.previewUrl)
    }
  }, [loadConfig])

  const selectFile = useCallback(async (file: File) => {
    const runId = ++runIdRef.current
    abortRef.current?.abort()
    abortRef.current = null

    if (selectedRef.current) {
      URL.revokeObjectURL(selectedRef.current.previewUrl)
    }

    const previewUrl = URL.createObjectURL(file)
    const initial: SelectedImage = { file, previewUrl, prepared: null }
    selectedRef.current = initial
    setSelected(initial)
    setResult(null)
    setError(null)
    setPhase('preparing')

    try {
      const prepared = await prepareImageFile(file)
      if (runId !== runIdRef.current) return
      const next = { ...initial, prepared }
      selectedRef.current = next
      setSelected(next)
      setPhase('ready')
    } catch (preparationError) {
      if (runId !== runIdRef.current) return
      setError({
        code: 'client_invalid',
        message:
          preparationError instanceof PreparationError
            ? preparationError.message
            : 'This image could not be prepared in the browser. Try another file.',
        retryable: false,
      })
      setPhase('error')
    }
  }, [])

  const analyze = useCallback(async () => {
    const current = selectedRef.current
    if (!current?.prepared) return

    if (configState.status === 'ready' && !configState.config.capability.usable) {
      setError({
        code: 'not_configured',
        message: configState.config.capability.message,
        retryable: false,
      })
      setPhase('error')
      return
    }

    const runId = ++runIdRef.current
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    let timedOut = false
    const timeout = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, CLIENT_TIMEOUT_MS)

    setPhase('analyzing')
    setError(null)
    setResult(null)

    try {
      const response = await postAnalysis(
        { original: current.file, prepared: current.prepared.blob },
        controller.signal,
      )
      if (runId !== runIdRef.current) return
      setResult(response)
      setPhase('success')
    } catch (requestError) {
      if (runId !== runIdRef.current) return
      if (timedOut) {
        setError({
          code: 'timeout',
          message: 'The analysis took too long to finish. Try again.',
          retryable: true,
        })
        setPhase('error')
        return
      }
      if (requestError instanceof DOMException && requestError.name === 'AbortError') {
        return
      }
      if (requestError instanceof AnalysisRequestError) {
        setError(requestError.toolError)
        setPhase('error')
        if (
          requestError.toolError.code === 'not_configured' ||
          requestError.toolError.code === 'unsupported_model' ||
          requestError.toolError.code === 'auth_failed'
        ) {
          void loadConfig()
        }
        return
      }
      setError({
        code: 'network_error',
        message: 'Something went wrong while contacting the analysis service. Try again.',
        retryable: true,
      })
      setPhase('error')
    } finally {
      clearTimeout(timeout)
      if (abortRef.current === controller) abortRef.current = null
    }
  }, [configState, loadConfig])

  const reset = useCallback(() => {
    runIdRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
    if (selectedRef.current) {
      URL.revokeObjectURL(selectedRef.current.previewUrl)
    }
    selectedRef.current = null
    setSelected(null)
    setResult(null)
    setError(null)
    setPhase('idle')
  }, [])

  const canAnalyze =
    phase === 'ready' &&
    Boolean(selected?.prepared) &&
    !(configState.status === 'ready' && !configState.config.capability.usable)

  const configBlocker =
    configState.status === 'ready' && !configState.config.capability.usable
      ? configState.config.capability.message
      : null

  return {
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
    refreshConfig: loadConfig,
  }
}

import { createHash } from 'node:crypto'

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterMs: number
}

export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>()

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly maxKeys = 5_000,
  ) {}

  check(key: string, now = Date.now()): RateLimitResult {
    const cutoff = now - this.windowMs
    const existing = this.hits.get(key) ?? []
    const recent = existing.filter((timestamp) => timestamp > cutoff)

    if (recent.length >= this.max) {
      this.hits.set(key, recent)
      const oldest = recent[0] ?? now
      return {
        allowed: false,
        remaining: 0,
        retryAfterMs: Math.max(0, oldest + this.windowMs - now),
      }
    }

    recent.push(now)
    this.hits.set(key, recent)

    if (this.hits.size > this.maxKeys) {
      const oldestKey = this.hits.keys().next().value
      if (typeof oldestKey === 'string') this.hits.delete(oldestKey)
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.max - recent.length),
      retryAfterMs: 0,
    }
  }
}

export class ConcurrencyGate {
  private active = 0

  constructor(private readonly max: number) {}

  tryAcquire(): boolean {
    if (this.active >= this.max) return false
    this.active += 1
    return true
  }

  release(): void {
    this.active = Math.max(0, this.active - 1)
  }

  get inFlight(): number {
    return this.active
  }
}

let configuredLimiter: { max: number; windowMs: number; limiter: SlidingWindowRateLimiter } | null = null
let configuredGate: { max: number; gate: ConcurrencyGate } | null = null

export function getRateLimiter(max: number, windowMs: number): SlidingWindowRateLimiter {
  if (
    !configuredLimiter ||
    configuredLimiter.max !== max ||
    configuredLimiter.windowMs !== windowMs
  ) {
    configuredLimiter = { max, windowMs, limiter: new SlidingWindowRateLimiter(max, windowMs) }
  }
  return configuredLimiter.limiter
}

export function getConcurrencyGate(max: number): ConcurrencyGate {
  if (!configuredGate || configuredGate.max !== max) {
    configuredGate = { max, gate: new ConcurrencyGate(max) }
  }
  return configuredGate.gate
}

export function clientKeyFromRequest(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const cf = request.headers.get('cf-connecting-ip')
  const real = request.headers.get('x-real-ip')
  const candidate = cf ?? real ?? forwarded?.split(',')[0] ?? 'unknown'
  const normalized = candidate.trim().slice(0, 64) || 'unknown'
  return createHash('sha256').update(normalized).digest('hex').slice(0, 24)
}

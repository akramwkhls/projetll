import { describe, expect, it } from 'vitest'
import { ConcurrencyGate, SlidingWindowRateLimiter, clientKeyFromRequest } from './rate-limit.server'

describe('sliding window rate limiter', () => {
  it('allows requests up to the limit, then reports a wait time', () => {
    const limiter = new SlidingWindowRateLimiter(2, 1_000)
    expect(limiter.check('client', 0)).toMatchObject({ allowed: true, remaining: 1 })
    expect(limiter.check('client', 100)).toMatchObject({ allowed: true, remaining: 0 })
    const denied = limiter.check('client', 200)
    expect(denied.allowed).toBe(false)
    expect(denied.remaining).toBe(0)
    expect(denied.retryAfterMs).toBe(800)
  })

  it('frees slots as the window slides', () => {
    const limiter = new SlidingWindowRateLimiter(1, 1_000)
    expect(limiter.check('client', 0).allowed).toBe(true)
    expect(limiter.check('client', 999).allowed).toBe(false)
    expect(limiter.check('client', 1_001).allowed).toBe(true)
  })

  it('keeps keys independent', () => {
    const limiter = new SlidingWindowRateLimiter(1, 1_000)
    expect(limiter.check('a', 0).allowed).toBe(true)
    expect(limiter.check('b', 0).allowed).toBe(true)
    expect(limiter.check('a', 1).allowed).toBe(false)
  })

  it('caps the number of tracked keys', () => {
    const limiter = new SlidingWindowRateLimiter(1, 60_000, 2)
    limiter.check('a', 0)
    limiter.check('b', 1)
    limiter.check('c', 2)
    expect(limiter.check('a', 3).allowed).toBe(true)
    expect(limiter.check('c', 4).allowed).toBe(false)
  })
})

describe('concurrency gate', () => {
  it('limits in-flight work and releases slots', () => {
    const gate = new ConcurrencyGate(2)
    expect(gate.tryAcquire()).toBe(true)
    expect(gate.tryAcquire()).toBe(true)
    expect(gate.tryAcquire()).toBe(false)
    expect(gate.inFlight).toBe(2)
    gate.release()
    expect(gate.inFlight).toBe(1)
    expect(gate.tryAcquire()).toBe(true)
  })
})

describe('client key derivation', () => {
  it('hashes forwarded addresses and never returns the raw address', () => {
    const request = new Request('https://verity.test/api/analyze', {
      headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' },
    })
    const key = clientKeyFromRequest(request)
    expect(key).toMatch(/^[a-f0-9]{24}$/)
    expect(key).not.toContain('203.0.113.9')
  })

  it('prefers Cloudflare and real IP headers', () => {
    const cf = clientKeyFromRequest(
      new Request('https://verity.test/', {
        headers: { 'cf-connecting-ip': '198.51.100.2', 'x-forwarded-for': '203.0.113.9' },
      }),
    )
    const real = clientKeyFromRequest(
      new Request('https://verity.test/', {
        headers: { 'x-real-ip': '198.51.100.2', 'x-forwarded-for': '203.0.113.9' },
      }),
    )
    expect(cf).toBe(real)

    const other = clientKeyFromRequest(
      new Request('https://verity.test/', {
        headers: { 'x-forwarded-for': '203.0.113.9' },
      }),
    )
    expect(other).not.toBe(cf)
  })

  it('falls back to a stable key when no address headers exist', () => {
    const request = new Request('https://verity.test/')
    expect(clientKeyFromRequest(request)).toBe(clientKeyFromRequest(request))
  })
})

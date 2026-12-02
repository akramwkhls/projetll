import { createFileRoute } from '@tanstack/react-router'
import { getPublicConfig } from '../../lib/server/public-config.server'

export const Route = createFileRoute('/api/config')({
  server: {
    handlers: {
      GET: async () => {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 10_000)
        try {
          const config = await getPublicConfig(process.env, fetch, controller.signal)
          return Response.json(config, {
            headers: {
              'cache-control': 'no-store',
              'x-content-type-options': 'nosniff',
            },
          })
        } catch {
          return Response.json(
            { error: 'Server configuration could not be read.' },
            { status: 500, headers: { 'cache-control': 'no-store' } },
          )
        } finally {
          clearTimeout(timeout)
        }
      },
    },
  },
})

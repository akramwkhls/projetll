import { createFileRoute } from '@tanstack/react-router'
import { handleAnalyzeRequest } from '../../lib/server/analyze-handler.server'

export const Route = createFileRoute('/api/analyze')({
  server: {
    handlers: {
      POST: ({ request }) => handleAnalyzeRequest(request),
    },
  },
})

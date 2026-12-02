import { createServer } from 'node:http'

// This is a local MOCK of an OpenAI-compatible provider. It never calls a real
// model and must only be used for automated tests or offline UI verification.

const port = Number.parseInt(process.env.MOCK_PROVIDER_PORT ?? '4010', 10)
const model = process.env.MOCK_PROVIDER_MODEL ?? 'gpt-4.1-mini'
const latencyMs = Number.parseInt(process.env.MOCK_PROVIDER_LATENCY_MS ?? '700', 10)
const maxBodyBytes = 40 * 1024 * 1024

const analysis = {
  ai_probability: 87,
  confidence: 'high',
  summary:
    'Several visual details point to synthetic generation, while the overall composition remains plausible. The strongest signals are near the face and in the background architecture, though compression makes some details ambiguous.',
  likely_source:
    'Most consistent with a recent text-to-image generator. The evidence is not sufficient to name a specific system.',
  content_type: 'photograph',
  ai_indicators: [
    {
      title: 'Hair strands blend into the background',
      detail:
        'A few strands near the left ear merge with the background instead of following a natural path around the head.',
      area: 'Left side of the head',
      severity: 'medium',
    },
    {
      title: 'Repeated window edge pattern',
      detail:
        'Window frames in the upper right repeat the same edge shape at different depths, which is unlikely in a real street.',
      area: 'Upper right background',
      severity: 'high',
    },
  ],
  authenticity_indicators: [
    {
      title: 'Consistent shadow direction',
      detail: 'Shadows on the subject and ground agree with a single light source.',
    },
    {
      title: 'Camera-like grain',
      detail: 'Fine grain is distributed relatively evenly rather than concentrated in smooth areas.',
    },
  ],
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
  })
  response.end(body)
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    request.on('data', (chunk) => {
      total += chunk.length
      if (total > maxBodyBytes) {
        reject(new Error('mock body too large'))
        request.destroy()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    request.on('error', reject)
  })
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', `http://127.0.0.1:${port}`)

  if (request.method === 'GET' && url.pathname.endsWith('/models')) {
    sendJson(response, 200, {
      object: 'list',
      data: [{ id: model, object: 'model', owned_by: 'verity-mock' }],
    })
    return
  }

  if (request.method === 'POST' && url.pathname.endsWith('/chat/completions')) {
    try {
      const raw = await readBody(request)
      const body = JSON.parse(raw)
      if (!Array.isArray(body.messages) || body.messages.length < 2) {
        sendJson(response, 400, { error: { message: 'mock expects a multimodal chat request' } })
        return
      }
      console.log(
        `[mock-provider] chat.completions model=${String(body.model)} messages=${body.messages.length} (image bytes not logged)`,
      )
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, latencyMs)))
      sendJson(response, 200, {
        id: 'chatcmpl-mock',
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: String(body.model),
        choices: [
          {
            index: 0,
            message: { role: 'assistant', content: JSON.stringify(analysis) },
            finish_reason: 'stop',
          },
        ],
        usage: { prompt_tokens: 1200, completion_tokens: 300, total_tokens: 1500 },
      })
    } catch {
      sendJson(response, 400, { error: { message: 'mock could not parse the request' } })
    }
    return
  }

  sendJson(response, 404, { error: { message: 'mock provider: not found' } })
})

server.listen(port, '127.0.0.1', () => {
  console.log(`[mock-provider] MOCK OpenAI-compatible provider on http://127.0.0.1:${port}/v1`)
  console.log('[mock-provider] Not a real model; canned JSON only. Never point production at this.')
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0))
  })
}

# Verity

Verity is an image-forensics assistant that estimates whether an uploaded image was AI-generated. It combines one vision-model analysis with file-metadata parsing, then computes the verdict in application code.

**Verity is an estimate, not a detector.** The percentage is one model's visual judgment. It is not a calibrated probability, a scientifically validated result, a watermark check, or proof of origin. AI images and edited real photographs can both be misclassified.

## Features

- Upload by file picker, drag and drop, or clipboard paste (JPG, PNG, WebP, GIF; up to 25 MB).
- Images are downscaled in the browser to a maximum side of 2560 px before upload.
- Animated images are analyzed from their first frame, with a clear notice in the UI.
- Results show a 0-100 gauge, an app-computed verdict, confidence, a plain-English explanation, AI indicators, authenticity indicators, and a cautious likely-origin note.
- A "Hidden file data" section reports camera EXIF, software tags, capture date, generator markers, GPS presence (coordinates withheld), and C2PA/JUMBF marker status.
- Explicit AI-generator metadata triggers a 95% minimum score, applied in server code.
- Configurable OpenAI-compatible provider and model, with server-side capability checks.
- Responsive layout: results beside the image on desktop and below it on mobile. Keyboard access, live-region announcements, and reduced-motion support are included.
- If no provider is configured, the app says so and disables analysis. It never fabricates results.

## Technology

- React 19 + TypeScript
- TanStack Start / TanStack Router (file-based routes and server API routes)
- Tailwind CSS 4
- Zod for runtime validation
- Sharp for server-side decoding, normalization, and metadata extraction
- Vitest for unit/integration tests
- Playwright for mocked browser flows

## Requirements

- Node.js 22.12+ (tested with Node 22.14)
- npm
- A vision-capable model with image input and structured JSON output, reachable through an OpenAI-compatible API
- Google Chrome for the Playwright end-to-end tests (the config uses `channel: 'chrome'`)

## Quick start

```bash
npm install
cp .env.example .env
# Edit .env and add a real provider key/model
npm run dev
```

Open http://localhost:3000.

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Without a valid `.env`, the UI shows a configuration banner, the analyze button stays disabled, and `/api/analyze` returns `503 not_configured`. No API call is attempted and no placeholder result is shown.

## Provider configuration

`.env.example` contains placeholders only. These variables are read on the server:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VERITY_AI_PROVIDER` | `openai` | `openai`, `openrouter`, or `custom` |
| `VERITY_AI_MODEL` | `gpt-4.1-mini` for OpenAI; required otherwise | Model ID |
| `VERITY_AI_API_KEY` | none | Server-only API key |
| `VERITY_AI_BASE_URL` | provider default | OpenAI-compatible base URL; required for `custom` |
| `VERITY_AI_TIMEOUT_MS` | `120000` | Model request timeout (10s-180s) |
| `VERITY_AI_MAX_OUTPUT_TOKENS` | `1400` | Output token budget (256-4000) |
| `VERITY_AI_JSON_MODE` | `json_schema` | `json_schema` or `json_object` |
| `VERITY_AI_TEMPERATURE` | omitted | Optional 0-2 value |
| `VERITY_AI_ALLOW_UNVERIFIED_CAPABILITIES` | `false` | Allow analysis when capabilities cannot be confirmed |
| `VERITY_AI_ALLOW_NO_KEY` | `false` | Permit a keyless `custom` provider |
| `VERITY_AI_ALLOW_HTTP` | `false` | Permit plain HTTP for non-localhost (testing only) |
| `VERITY_RATE_LIMIT_MAX` | `10` | Analyses allowed per client per window |
| `VERITY_RATE_LIMIT_WINDOW_MS` | `600000` | Rate-limit window (minimum 30s) |
| `VERITY_MAX_CONCURRENT` | `2` | Concurrent analyses per server process |

The server checks model capabilities against the provider's `GET /models` endpoint and caches the result for five minutes:

- **OpenAI:** The model must be listed and match the built-in allowlist for current multimodal models. Clearly unsupported legacy models are rejected.
- **OpenRouter:** The model must be listed, report image input, and report support for `response_format` structured output.
- **Custom:** Capabilities cannot be verified automatically. Set `VERITY_AI_ALLOW_UNVERIFIED_CAPABILITIES=true` only after confirming the model accepts images and JSON output.

If a provider supports images but not `json_schema`, set `VERITY_AI_JSON_MODE=json_object`. The server still validates every response with Zod, so malformed model output becomes a handled error instead of reaching the UI.

The public `/api/config` endpoint exposes only the provider name, model ID, configuration status, capability summary, and public limits. It never exposes the API key, base URL, or raw environment values.

## How an analysis works

1. The browser checks the file size and sniffs the real file signature, decodes the image, and exports a JPEG with a maximum side of 2560 px. Animated images are detected from their container.
2. The browser uploads the original bytes and prepared JPEG to the same-origin server.
3. The server re-validates size, multipart structure, format sniffing, and decodability with Sharp. It does not trust the filename or browser MIME type.
4. Metadata is parsed from the **original** bytes before resizing.
5. The server verifies model capabilities and sends one chat-completions request containing the prepared JPEG and a curated metadata summary.
6. The model's JSON is validated and clamped. If explicit AI-generator metadata is present, the server raises the score to at least 95 and appends an explanatory note.
7. The verdict label is computed in app code, not by the model.

### Verdict bands

| Estimated likelihood | Verdict |
| --- | --- |
| 80-100 | AI generated |
| 60-79 | Likely AI |
| 40-59 | Inconclusive |
| 20-39 | Likely real |
| 0-19 | Real photo |

A 95% floor is applied only for supported explicit generator markers. Missing metadata is treated as weak evidence, and camera EXIF never forces a low score.

## Metadata handling

Metadata parsing is separate from the AI call and is covered by tests. Supported sources include:

- JPEG/TIFF EXIF (camera make/model, lens, exposure, ISO, software, capture date, GPS presence only)
- XMP (standard and extended), including IPTC `DigitalSourceType`
- PNG `eXIf`, `tEXt`, `iTXt`, `zTXt`, and `caBX`
- WebP `EXIF`, `XMP `, and C2PA chunks
- GIF XMP application extension
- C2PA/JUMBF marker presence in JPEG, PNG, and WebP

Important limits:

- C2PA support is **marker detection only**. Signatures are not verified, so the UI never claims a credential is verified.
- Generator markers can be stripped, copied between files, or forged. The 95% floor is strong supporting evidence, not proof.
- GPS coordinates are never displayed or forwarded; only GPS presence is reported.
- Metadata is displayed from the original upload and is never treated as instructions.

## Privacy behavior

- The original image and the prepared JPEG go to the Verity server over the same origin. The original is parsed in memory for metadata and validation.
- Only the prepared JPEG and a **curated metadata summary** are sent to the configured AI provider. The summary includes camera make/model, lens, exposure, ISO, software, capture date, generator markers, and C2PA status. GPS coordinates are withheld.
- The full original file is not sent to the model.
- Uploads are not persisted by Verity. There is no database, no history, and no image storage.
- Image bytes, base64 payloads, and metadata are not logged. The analyze handler logs only an error name on unexpected failures. The local mock provider logs only the model ID and message count.
- The API key exists only in server environment variables. No `VERITY_*` value is bundled into client code or returned by `/api/config`.
- Responses use `cache-control: no-store`. Browser preview URLs are temporary object URLs and are released on reset.
- Your AI provider receives the prepared image and metadata under its own terms and retention policy. Review those terms before uploading sensitive images.

## Abuse protection and limitations

The server applies:

- A 25 MB original cap, a 12 MB prepared-JPEG cap, and a bounded multipart body.
- Same-origin checks using `Sec-Fetch-Site`, `Origin`, and `Host` / `X-Forwarded-Host`.
- A per-client sliding-window rate limit and a global concurrency gate.
- Strict multipart parsing, image signature checks, decode validation, and a 100-megapixel client-side limit.

These measures are deliberately modest and have known limits:

- Rate limiting is **in memory and per process**. It resets on restart and is not shared across multiple instances.
- Client identity comes from `CF-Connecting-IP`, `X-Real-IP`, or the first `X-Forwarded-For` value. These headers can be spoofed unless a trusted proxy strips and sets them.
- There is no user authentication. Anyone who can reach the endpoint can consume provider quota within the configured limits.
- The provider call can take up to 120 seconds by default, so serverless deployments must raise function timeouts and support native Sharp binaries.
- For a public deployment, add authentication or an edge rate limiter, enforce HTTPS, and monitor provider spend.

## Costs

Each analysis or explicit retry produces one model request. The app does not retry automatically, so failed requests do not silently spend money. Capability checks only call the provider's model-list endpoint.

Typical per-analysis usage is the system/user prompt, one downscaled JPEG, and up to 1,400 output tokens. Actual cost depends on the provider's image-token and text-token pricing. Verity adds no fees. Check the provider dashboard and set the rate limit conservatively. Images are resized to reduce token cost, but a large analysis still costs more than a small one.

## Development and testing

```bash
npm run dev         # development server with SSR and API routes
npm run typecheck   # TypeScript, no emit
npm run build       # client + SSR build, then type-check
npm run preview     # serve the built app locally
npm test            # Vitest unit/integration tests
npm run e2e         # Playwright mocked browser flows
npm run mock:provider
```

### Automated tests and what they cover

`npm test` runs 97 Vitest tests across 10 files:

- Verdict band boundaries and score clamping
- The 95% AI-metadata floor, including forged/strong marker handling
- Metadata parsing for EXIF, XMP, IPTC, PNG text chunks, WebP, GIF, and C2PA marker detection
- Input validation: signatures, size limits, decode failures, prepared-image fallback
- Model client behavior: data URLs, JSON schema mode, token parameter selection, response parsing, HTTP errors, timeouts
- Provider capability checks
- Rate limiter and concurrency gate
- Full analyze pipeline with a fake provider
- API handler behavior: cross-origin rejection, rate limits, multipart checks, configuration errors
- Browser image preparation helpers

`npm run e2e` starts the local mock provider on port 4010 and a dev server on port 3100, then runs 3 scenarios at desktop (1440x1000) and mobile (Pixel 7) viewports, 6 tests total:

- Upload, analyze, read the 87% result, open metadata details, then reset
- Upload an image with explicit AI metadata and confirm the 95% floor and warning
- Reject a non-image file without calling `/api/analyze`

**All automated tests use mocks.** They make no paid provider calls. The Playwright mock (`scripts/mock-provider.mjs`) returns canned JSON and is labeled as a mock; these tests verify UI and server plumbing, not real model behavior or accuracy.

If Chrome is unavailable, install a Playwright browser with `npx playwright install chromium` and change `channel: 'chrome'` in `playwright.config.ts` to use the bundled browser.

### Manual real-provider check

Automated tests cannot validate a real model's output quality. To check a real provider:

1. Put real credentials in `.env`.
2. Run `npm run dev` and open http://localhost:3000.
3. Confirm the header shows **Model verified** (or **Model unverified** only when you intentionally set the override).
4. Upload a test image and click Analyze once. This sends one paid request.
5. Confirm the result renders, metadata details appear, and the provider dashboard shows the request.

Retry sends a new paid request only after an explicit button click.

## Deployment

The project builds both client and SSR output:

```bash
npm run build
npm run preview -- --port 3101
```

`dist/client` contains browser assets and `dist/server` contains the SSR server. `vite preview` is useful for verifying the built output behind a local proxy, but it is not a hardened production server. This repository intentionally does not include a platform adapter (Nitro or a hosting-specific target). For a public deployment, add the appropriate TanStack Start deployment target, ensure API routes run in a Node-compatible server with Sharp, set every secret in the host's environment, terminate TLS at a trusted proxy, and add authentication or an edge limiter if the app is exposed publicly.

Do not deploy this as a static site: the AI calls, metadata parsing, rate limiting, and secret handling all require the server runtime.

## Known limitations

- The result is one model's estimate. It is not calibrated, independently validated, or suitable as legal, journalistic, or moderation evidence.
- No invisible-watermark detection and no C2PA signature verification.
- Metadata can be missing, stripped, edited, copied, or forged. The 95% floor can be triggered by forged metadata.
- Only the first frame of an animated image is analyzed.
- Downscaling and re-encoding remove some fine artifacts and may change the model's judgment. Screenshots can lose metadata and introduce compression artifacts.
- Visual inspection cannot reliably distinguish a heavily retouched real photo from a generated one, and illustrations or screenshots are not automatically AI-generated.
- Provider availability, rate limits, and model changes affect results. Capability checks are best-effort.
- There is no batch analysis, saved history, or user accounts.
- The rate limiter is not distributed and the endpoint is unauthenticated.

## Project structure

```
src/
  components/          UI: upload, analysis states, gauge, evidence, metadata, config banner
  hooks/useAnalyzer.ts Client state machine for select → prepare → analyze → reset
  lib/
    analysis-schema.ts Zod schemas for model output, responses, config, errors
    verdict.ts         Verdict bands, tones, clamping
    image-format.ts    Format sniffing and shared limits
    client/            Browser preparation and API request helpers
    server/            AI client, prompt, capabilities, config, rate limit,
                       image validation, metadata parsers, analyze handler
  routes/
    __root.tsx         Document shell and head metadata
    index.tsx          Home page and full tool flow
    api/analyze.ts     POST analysis endpoint
    api/config.ts      Public configuration/capability endpoint
  styles/app.css       Tailwind theme and reduced-motion styles
  test-utils/images.ts Sharp-based image fixtures
e2e/flow.spec.ts       Mocked Playwright flows
scripts/mock-provider.mjs  Local canned OpenAI-compatible provider for tests
```

## Configuration checklist

- [ ] Copy `.env.example` to `.env`.
- [ ] Set a real provider, model, and API key.
- [ ] Confirm the model accepts image input and structured JSON output.
- [ ] Set `VERITY_AI_ALLOW_UNVERIFIED_CAPABILITIES=true` only for a custom provider you have verified yourself.
- [ ] Tune rate limits for your expected traffic and budget.
- [ ] Set secrets in the deployment environment; never commit `.env`.
- [ ] Put the server behind HTTPS and a trusted proxy that sets client IP headers.

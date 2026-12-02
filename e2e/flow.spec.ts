import { test, expect, type TestInfo } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import {
  createJpegBase,
  trainedAlgorithmicXmp,
  withJpegXmp,
} from '../src/test-utils/images'

// These tests run against a local OpenAI-compatible MOCK provider
// (scripts/mock-provider.mjs). No real model is called and no API costs are
// incurred. The mock returns a fixed 87% analysis (or 95% after the metadata
// floor is applied by the real server code).

async function writeFixture(testInfo: TestInfo, withAiMetadata: boolean): Promise<string> {
  const base = await createJpegBase(1200, 900)
  const bytes = withAiMetadata
    ? withJpegXmp(base, trainedAlgorithmicXmp())
    : base
  const path = testInfo.outputPath(withAiMetadata ? 'generated.jpg' : 'photo.jpg')
  await writeFile(path, bytes)
  return path
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Model verified').first()).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText('Analysis is not configured')).toHaveCount(0)
})

test('upload → analysis → results → reset', async ({ page }, testInfo) => {
  const file = await writeFixture(testInfo, false)

  await page.getByTestId('file-input').setInputFiles(file)
  await expect(page.getByTestId('image-preview')).toBeVisible()

  const analyze = page.getByTestId('analyze-button')
  await expect(analyze).toBeEnabled()
  await analyze.click()

  await expect(page.getByRole('heading', { name: 'Analyzing the image' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Estimated result' })).toBeVisible({
    timeout: 45_000,
  })

  await expect(
    page.getByRole('img', { name: /Estimated AI-generation likelihood: 87 percent/ }),
  ).toBeVisible()
  await expect(page.getByRole('img', { name: /Verdict: AI generated/ })).toBeVisible()
  await expect(page.getByText('Hair strands blend into the background')).toBeVisible()
  await expect(page.getByText('Repeated window edge pattern')).toBeVisible()
  await expect(page.getByText('Consistent shadow direction')).toBeVisible()
  await expect(page.getByText(/OpenAI · gpt-4\.1-mini/)).toBeVisible()
  await expect(page.getByText('Photograph', { exact: true })).toBeVisible()

  await page.getByText('Hidden file data', { exact: true }).click()
  await expect(page.getByText(/No generator-specific metadata found/)).toBeVisible()
  await expect(page.getByText(/File metadata is supporting evidence only/)).toBeVisible()
  await expect(page.getByText('No C2PA content-credentials marker detected.')).toBeVisible()

  const fitsViewport = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
  )
  expect(fitsViewport).toBe(true)

  await page.getByRole('button', { name: /Analyze another image/ }).click()
  await expect(page.getByRole('heading', { name: 'Drop an image to examine' })).toBeVisible()
  await expect(page.getByTestId('image-preview')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Estimated result' })).toHaveCount(0)
})

test('embedded AI metadata applies the 95% floor', async ({ page }, testInfo) => {
  const file = await writeFixture(testInfo, true)

  await page.getByTestId('file-input').setInputFiles(file)
  await page.getByTestId('analyze-button').click()

  await expect(page.getByRole('heading', { name: 'Estimated result' })).toBeVisible({
    timeout: 45_000,
  })
  await expect(
    page.getByRole('img', { name: /Estimated AI-generation likelihood: 95 percent/ }),
  ).toBeVisible()
  await expect(page.getByText('Score raised by embedded metadata')).toBeVisible()

  await page.getByText('Hidden file data', { exact: true }).click()
  await expect(page.getByText('Explicit AI signal')).toBeVisible()
  await expect(page.getByText(/trainedAlgorithmicMedia/)).toBeVisible()
})

test('unsupported file is rejected without calling the analysis API', async ({
  page,
}, testInfo) => {
  let analyzeRequests = 0
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/analyze') analyzeRequests += 1
  })

  const file = testInfo.outputPath('not-an-image.jpg')
  await writeFile(file, 'This is plain text, not an image.')

  await page.getByTestId('file-input').setInputFiles(file)
  await expect(page.getByText(/not a supported image/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Start over/ })).toBeVisible()
  expect(analyzeRequests).toBe(0)

  await page.getByRole('button', { name: /Start over/ }).click()
  await expect(page.getByRole('heading', { name: 'Drop an image to examine' })).toBeVisible()
  expect(analyzeRequests).toBe(0)
})

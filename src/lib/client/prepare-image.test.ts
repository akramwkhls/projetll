import { describe, expect, it } from 'vitest'
import { PreparationError, prepareImageFile } from './prepare-image'
import { MAX_ORIGINAL_BYTES } from '../image-format'

describe('browser image preparation guards', () => {
  it('rejects empty files', async () => {
    await expect(prepareImageFile(new File([], 'empty.jpg', { type: 'image/jpeg' }))).rejects.toThrow(
      PreparationError,
    )
  })

  it('rejects files above the 25 MB limit', async () => {
    const oversized = new Uint8Array(MAX_ORIGINAL_BYTES + 1)
    oversized.set([0xff, 0xd8, 0xff, 0xe0], 0)
    await expect(
      prepareImageFile(new File([oversized], 'big.jpg', { type: 'image/jpeg' })),
    ).rejects.toThrow(/25 MB/)
  })

  it('rejects files whose content is not a supported image', async () => {
    const text = new File(['just some text'], 'notes.jpg', { type: 'image/jpeg' })
    await expect(prepareImageFile(text)).rejects.toThrow(/not a supported image/)
  })
})

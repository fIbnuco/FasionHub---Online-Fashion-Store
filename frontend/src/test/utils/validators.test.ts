import { describe, expect, it } from 'vitest'
import { isValidEmail, isValidPassword, isValidPhone } from '@/utils/validators'
import { errorMessage } from '@/utils/error'
import { ApiRequestError } from '@/services/api'
import { formatPrice, statusLabels } from '@/utils/format'

describe('validators', () => {
  it('memvalidasi email', () => {
    expect(isValidEmail('demo@fashionhub.local')).toBe(true)
    expect(isValidEmail('demo@fashionhub')).toBe(false)
    expect(isValidEmail('demo fashionhub@mail.com')).toBe(false)
  })

  it('memvalidasi password dan telepon', () => {
    expect(isValidPassword('12345678')).toBe(true)
    expect(isValidPassword('1234567')).toBe(false)
    expect(isValidPhone('+62 812-3456-7890')).toBe(true)
    expect(isValidPhone('abc')).toBe(false)
  })
})

describe('format & error', () => {
  it('memformat harga Rupiah', () => {
    expect(formatPrice(12500)).toContain('12.500')
  })

  it('menyediakan label status', () => {
    expect(statusLabels.pending_payment).toBe('Menunggu Pembayaran')
  })

  it('membaca pesan ApiRequestError', () => {
    const error = new ApiRequestError(403, {
      error: { code: 'FORBIDDEN', message: 'Akses ditolak', details: {} },
    })
    expect(errorMessage(error)).toBe('Akses ditolak')
    expect(error.status).toBe(403)
  })
})

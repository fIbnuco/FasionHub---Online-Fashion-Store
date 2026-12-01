import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '@/services/api'
import { syncCart } from '@/services/cart'

const { postMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
}))

vi.mock('@/services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/api')>()
  return { ...actual, api: { ...actual.api, post: postMock } }
})

function insufficientStock(variantId: number, availableStock: number): ApiRequestError {
  return new ApiRequestError(409, {
    error: {
      code: 'INSUFFICIENT_STOCK',
      message: 'Stok tidak cukup.',
      details: { variant_id: variantId, available_stock: availableStock },
    },
  })
}

describe('syncCart', () => {
  beforeEach(() => {
    postMock.mockReset()
  })

  it('menyesuaikan quantity stale ke stok terkini lalu mengulang sinkronisasi', async () => {
    postMock
      .mockRejectedValueOnce(insufficientStock(7, 2))
      .mockResolvedValueOnce({ data: [{ variant_id: 7, quantity: 2 }] })

    await expect(syncCart([{ variant_id: 7, quantity: 5 }])).resolves.toEqual({
      data: [{ variant_id: 7, quantity: 2 }],
    })

    expect(postMock).toHaveBeenCalledTimes(2)
    expect(postMock).toHaveBeenNthCalledWith(1, '/api/cart/sync', {
      items: [{ variant_id: 7, quantity: 5 }],
    })
    expect(postMock).toHaveBeenNthCalledWith(2, '/api/cart/sync', {
      items: [{ variant_id: 7, quantity: 2 }],
    })
  })

  it('menyesuaikan beberapa varian yang quantity-nya melebihi stok', async () => {
    postMock
      .mockRejectedValueOnce(insufficientStock(7, 2))
      .mockRejectedValueOnce(insufficientStock(8, 3))
      .mockResolvedValueOnce({ data: [] })

    await syncCart([
      { variant_id: 7, quantity: 5 },
      { variant_id: 8, quantity: 9 },
    ])

    expect(postMock).toHaveBeenCalledTimes(3)
    expect(postMock).toHaveBeenLastCalledWith('/api/cart/sync', {
      items: [
        { variant_id: 7, quantity: 2 },
        { variant_id: 8, quantity: 3 },
      ],
    })
  })

  it('tidak mengubah payload dan tetap melempar error jika stok habis', async () => {
    const error = insufficientStock(7, 0)
    postMock.mockRejectedValueOnce(error)

    await expect(syncCart([{ variant_id: 7, quantity: 5 }])).rejects.toBe(error)
    expect(postMock).toHaveBeenCalledTimes(1)
    expect(postMock).toHaveBeenCalledWith('/api/cart/sync', {
      items: [{ variant_id: 7, quantity: 5 }],
    })
  })
})

import { ApiRequestError, api } from './api'
import type { CartLine } from '@/types'

export function fetchCart(): Promise<{ data: CartLine[] }> {
  return api.get('/api/cart')
}

export async function syncCart(
  items: { variant_id: number; quantity: number }[],
): Promise<{ data: CartLine[] }> {
  let payload = items.map((item) => ({ ...item }))
  let lastError: unknown

  for (let attempt = 0; attempt <= payload.length; attempt += 1) {
    try {
      return await api.post<{ data: CartLine[] }>('/api/cart/sync', { items: payload })
    } catch (error) {
      lastError = error
      if (!(error instanceof ApiRequestError) || error.code !== 'INSUFFICIENT_STOCK') throw error

      const variantId = Number(error.details.variant_id)
      const availableStock = Number(error.details.available_stock)
      if (!Number.isInteger(variantId) || !Number.isFinite(availableStock) || availableStock < 1) throw error

      const index = payload.findIndex((item) => item.variant_id === variantId)
      if (index === -1 || payload[index].quantity <= availableStock) throw error

      const adjustedQuantity = Math.floor(availableStock)
      payload = payload.map((item, itemIndex) =>
        itemIndex === index ? { ...item, quantity: adjustedQuantity } : item,
      )
    }
  }

  throw lastError ?? new Error('Gagal menyinkronkan keranjang.')
}

export function setCartQuantity(itemId: number, quantity: number): Promise<{ data: CartLine }> {
  return api.patch(`/api/cart/items/${itemId}`, { quantity })
}

export function removeCartItem(itemId: number): Promise<{ data: { deleted: boolean } }> {
  return api.delete(`/api/cart/items/${itemId}`)
}

import { beforeEach, describe, expect, it } from 'vitest'
import { selectCartCount, selectCartSubtotal, useCartStore } from '@/store/cart'
import type { CartLine } from '@/types'

const baseLine = {
  variant_id: 1,
  product_id: 10,
  product_slug: 'kaos-premium',
  product_name: 'Kaos Premium',
  image_url: null,
  size: 'M',
  color: 'Hitam',
  color_hex: '#111111',
  sku: 'FH-KPM-M-HIT',
  unit_price: 100_000,
  available_stock: 3,
}

describe('cart store', () => {
  beforeEach(() => useCartStore.setState({ lines: [] }))

  it('menambah line baru dan menghitung subtotal', () => {
    useCartStore.getState().add(baseLine, 2)
    const state = useCartStore.getState()
    expect(state.lines).toHaveLength(1)
    expect(selectCartCount(state)).toBe(2)
    expect(selectCartSubtotal(state)).toBe(200_000)
  })

  it('membatasi quantity sesuai stok', () => {
    useCartStore.getState().add(baseLine, 10)
    expect(useCartStore.getState().lines[0].quantity).toBe(3)
    useCartStore.getState().setQuantity(1, 99)
    expect(useCartStore.getState().lines[0].line_total).toBe(300_000)
  })

  it('menggabungkan varian yang sama', () => {
    useCartStore.getState().add(baseLine, 1)
    useCartStore.getState().add(baseLine, 1)
    expect(useCartStore.getState().lines).toHaveLength(1)
    expect(useCartStore.getState().lines[0].quantity).toBe(2)
  })

  it('menghapus dan mengosongkan keranjang', () => {
    useCartStore.getState().add(baseLine, 1)
    useCartStore.getState().remove(1)
    expect(selectCartCount(useCartStore.getState())).toBe(0)
    useCartStore.getState().add(baseLine, 1)
    useCartStore.getState().clear()
    expect(useCartStore.getState().lines).toEqual([])
  })

  it('mengganti seluruh keranjang dari server', () => {
    const serverLine: CartLine = { ...baseLine, quantity: 2, line_total: 200_000 }
    useCartStore.getState().replace([serverLine])
    expect(selectCartSubtotal(useCartStore.getState())).toBe(200_000)
  })
})

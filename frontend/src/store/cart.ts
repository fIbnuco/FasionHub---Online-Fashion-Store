import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartLine } from '@/types'

type NewCartLine = Omit<CartLine, 'quantity' | 'line_total'>

interface CartState {
  lines: CartLine[]
  add: (line: NewCartLine, quantity?: number) => void
  setQuantity: (variantId: number, quantity: number) => void
  remove: (variantId: number) => void
  clear: () => void
  replace: (lines: CartLine[]) => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line, quantity = 1) =>
        set((state) => {
          const existing = state.lines.find((item) => item.variant_id === line.variant_id)
          if (existing) {
            const next = Math.min(existing.quantity + quantity, Math.max(1, existing.available_stock))
            return {
              lines: state.lines.map((item) =>
                item.variant_id === line.variant_id
                  ? { ...item, quantity: next, line_total: item.unit_price * next }
                  : item,
              ),
            }
          }
          const capped = Math.min(Math.max(1, quantity), Math.max(1, line.available_stock))
          return {
            lines: [
              ...state.lines,
              { ...line, quantity: capped, line_total: line.unit_price * capped },
            ],
          }
        }),
      setQuantity: (variantId, quantity) =>
        set((state) => ({
          lines: state.lines.map((item) => {
            if (item.variant_id !== variantId) return item
            const capped = Math.min(Math.max(1, quantity), Math.max(1, item.available_stock))
            return { ...item, quantity: capped, line_total: item.unit_price * capped }
          }),
        })),
      remove: (variantId) =>
        set((state) => ({ lines: state.lines.filter((item) => item.variant_id !== variantId) })),
      clear: () => set({ lines: [] }),
      replace: (lines) => set({ lines }),
    }),
    {
      name: 'fashionhub-cart',
      partialize: (state) => ({ lines: state.lines }),
    },
  ),
)

export const selectCartCount = (state: CartState): number =>
  state.lines.reduce((total, item) => total + item.quantity, 0)

export const selectCartSubtotal = (state: CartState): number =>
  state.lines.reduce((total, item) => total + item.line_total, 0)

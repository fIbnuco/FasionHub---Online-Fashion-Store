import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

const memory = new Map<string, string>()

const memoryStorage: Storage = {
  get length() {
    return memory.size
  },
  clear: () => memory.clear(),
  getItem: (key) => memory.get(key) ?? null,
  key: (index) => Array.from(memory.keys())[index] ?? null,
  removeItem: (key) => {
    memory.delete(key)
  },
  setItem: (key, value) => {
    memory.set(key, String(value))
  },
}

Object.defineProperty(globalThis, 'localStorage', {
  value: memoryStorage,
  configurable: true,
  writable: true,
})

afterEach(async () => {
  cleanup()
  memory.clear()
  const [{ useAuthStore }, { useCartStore }, { useUiStore }] = await Promise.all([
    import('@/store/auth'),
    import('@/store/cart'),
    import('@/store/ui'),
  ])
  useAuthStore.setState({ user: null })
  useCartStore.setState({ lines: [] })
  useUiStore.setState({ toasts: [] })
})

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ProductCard } from '@/components/product-card'
import { CartPage } from '@/pages/CartPage'
import { HomePage } from '@/pages/HomePage'
import { useCartStore } from '@/store/cart'
import type { CartLine, Product } from '@/types'

const { mockProduct } = vi.hoisted(() => ({
  mockProduct: {
    id: 1,
    name: 'Kaos Uji',
    slug: 'kaos-uji',
    description: 'Produk untuk regression test.',
    material: null,
    care_instructions: null,
    gender: 'men' as const,
    base_price: 100000,
    discount_percent: 0,
    price: 100000,
    is_featured: true,
    is_active: true,
    category: {
      id: 1,
      name: 'Kaos',
      slug: 'kaos',
      description: null,
      image_url: null,
      is_active: true,
    },
    images: [{ id: 1, url: '/kaos.jpg', alt_text: null, sort_order: 0 }],
    variants: [
      {
        id: 1,
        product_id: 1,
        sku: 'KAOS-M',
        size: 'M',
        color: 'Hitam',
        color_hex: '#111111',
        stock: 2,
        price_override: null,
        price: 100000,
        is_active: true,
      },
    ],
    created_at: null,
  },
}))

vi.mock('@/hooks/useCatalog', () => ({
  useCategories: () => ({ data: { data: [] }, isLoading: false }),
  useProducts: () => ({ data: { data: [mockProduct] }, isLoading: false }),
}))

const product = mockProduct as Product

const cartLine: CartLine = {
  variant_id: 1,
  product_id: 1,
  product_slug: 'kaos-uji',
  product_name: 'Kaos Uji',
  image_url: '/kaos.jpg',
  size: 'M',
  color: 'Hitam',
  color_hex: '#111111',
  sku: 'KAOS-M',
  unit_price: 100000,
  line_total: 100000,
  available_stock: 2,
  quantity: 1,
}

describe('link detail produk', () => {
  it('ProductCard memakai path /product/:slug', () => {
    render(
      <MemoryRouter>
        <ProductCard product={product} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link')).toHaveAttribute('href', '/product/kaos-uji')
  })

  it('HomePage memakai path /product/:slug untuk produk unggulan', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    const links = screen.getAllByRole('link', { name: /kaos uji/i })
    expect(links.length).toBeGreaterThanOrEqual(2)
    links.forEach((link) => expect(link).toHaveAttribute('href', '/product/kaos-uji'))
  })

  it('CartPage memakai path /product/:slug untuk gambar dan nama produk', () => {
    useCartStore.setState({ lines: [cartLine] })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    const links = screen.getAllByRole('link', { name: /kaos uji/i })
    expect(links).toHaveLength(2)
    links.forEach((link) => expect(link).toHaveAttribute('href', '/product/kaos-uji'))
  })
})

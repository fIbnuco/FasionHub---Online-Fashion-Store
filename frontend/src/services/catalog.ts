import { api } from './api'
import type { Category, Meta, Product, ProductFilters } from '@/types'

export interface ProductListResponse {
  data: Product[]
  meta: Meta
}

export async function fetchProducts(filters: ProductFilters = {}): Promise<ProductListResponse> {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  })
  const query = params.toString()
  return api.get<ProductListResponse>(`/api/products${query ? `?${query}` : ''}`)
}

export function fetchProduct(slug: string): Promise<{ data: Product }> {
  return api.get(`/api/products/${encodeURIComponent(slug)}`)
}

export function fetchCategories(): Promise<{ data: Category[] }> {
  return api.get('/api/categories')
}

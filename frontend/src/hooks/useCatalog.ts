import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchCategories, fetchProducts, type ProductListResponse } from '@/services/catalog'
import type { ProductFilters } from '@/types'

export function useProducts(filters: ProductFilters) {
  return useQuery<ProductListResponse>({
    queryKey: ['products', filters],
    queryFn: () => fetchProducts(filters),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 10 * 60 * 1000,
  })
}

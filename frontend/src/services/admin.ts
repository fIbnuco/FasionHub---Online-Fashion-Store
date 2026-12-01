import { api } from './api'
import type { AdminOverview, Category, Order, Product, User } from '@/types'

export interface VariantPayload {
  id?: number
  sku: string
  size: string
  color: string
  color_hex: string
  stock: number
  price_override: number | null
  is_active: boolean
}

export interface ProductPayload {
  category_id: number
  name: string
  description: string
  material: string | null
  care_instructions: string | null
  gender: 'men' | 'women' | 'unisex'
  base_price: number
  discount_percent: number
  is_featured: boolean
  is_active: boolean
  images: string[]
  variants: VariantPayload[]
}

export interface CategoryPayload {
  name: string
  description: string | null
  image_url: string | null
  is_active: boolean
}

export const adminApi = {
  overview: () => api.get<{ data: AdminOverview }>('/api/admin/overview'),
  products: () => api.get<{ data: Product[] }>('/api/admin/products'),
  saveProduct: (payload: ProductPayload, id?: number) =>
    id
      ? api.patch<{ data: Product }>(`/api/admin/products/${id}`, payload)
      : api.post<{ data: Product }>('/api/admin/products', payload),
  deleteProduct: (id: number) => api.delete(`/api/admin/products/${id}`),
  createVariant: (productId: number, payload: VariantPayload) =>
    api.post<{ data: Product }>(`/api/admin/products/${productId}/variants`, payload),
  updateVariant: (id: number, payload: Partial<VariantPayload>) =>
    api.patch<{ data: Product }>(`/api/admin/variants/${id}`, payload),
  categories: () => api.get<{ data: Category[] }>('/api/admin/categories'),
  saveCategory: (payload: CategoryPayload, id?: number) =>
    id
      ? api.patch<{ data: Category }>(`/api/admin/categories/${id}`, payload)
      : api.post<{ data: Category }>('/api/admin/categories', payload),
  deleteCategory: (id: number) => api.delete(`/api/admin/categories/${id}`),
  orders: () => api.get<{ data: Order[] }>('/api/admin/orders'),
  orderDetail: (id: number) => api.get<{ data: Order }>(`/api/admin/orders/${id}`),
  updateOrderStatus: (id: number, status: string) =>
    api.patch<{ data: Order }>(`/api/admin/orders/${id}/status`, { status }),
  users: () => api.get<{ data: User[] }>('/api/admin/users'),
}

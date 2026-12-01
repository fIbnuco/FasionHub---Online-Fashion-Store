import { api } from './api'
import type { Order } from '@/types'

export interface OrderPayload {
  address_id?: number | null
  recipient_name?: string
  phone?: string
  address_text?: string
  city?: string
  postal_code?: string
  payment_method: 'transfer_bca' | 'klik_bca' | 'cod'
  notes?: string
}

export const ordersApi = {
  create: (payload: OrderPayload) => api.post<{ data: Order }>('/api/orders', payload),
  list: () => api.get<{ data: Order[] }>('/api/orders'),
  detail: (orderNumber: string) => api.get<{ data: Order }>(`/api/orders/${orderNumber}`),
}

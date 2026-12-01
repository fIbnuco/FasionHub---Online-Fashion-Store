import { api } from './api'
import type { Address, User } from '@/types'

export interface AuthResponse {
  data: User
  message?: string
}

export interface MeResponse {
  data: { user: User | null }
}

export interface RegisterPayload {
  email: string
  password: string
  full_name: string
}

export interface LoginPayload {
  email: string
  password: string
}

export type AddressPayload = Omit<Address, 'id'>

export const authApi = {
  me: () => api.get<MeResponse>('/api/auth/me'),
  register: (payload: RegisterPayload) => api.post<AuthResponse>('/api/auth/register', payload),
  login: (payload: LoginPayload) => api.post<AuthResponse>('/api/auth/login', payload),
  logout: () => api.post<{ data: { logged_out: boolean } }>('/api/auth/logout'),
  updateProfile: (full_name: string) =>
    api.patch<AuthResponse>('/api/auth/profile', { full_name }),
  addresses: () => api.get<{ data: Address[] }>('/api/addresses'),
  createAddress: (payload: AddressPayload) =>
    api.post<{ data: Address }>('/api/addresses', payload),
  updateAddress: (id: number, payload: AddressPayload) =>
    api.patch<{ data: Address }>(`/api/addresses/${id}`, payload),
  deleteAddress: (id: number) => api.delete<{ data: { deleted: boolean } }>(`/api/addresses/${id}`),
}

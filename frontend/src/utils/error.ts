import { ApiRequestError } from '@/services/api'

export function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) return error.message
  if (error instanceof Error) return error.message
  return 'Terjadi kesalahan. Silakan coba lagi.'
}

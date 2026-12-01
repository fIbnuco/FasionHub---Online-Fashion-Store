import type { OrderStatus } from '@/types'

const formatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export function formatPrice(value: number): string {
  return formatter.format(value)
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export const statusLabels: Record<OrderStatus, string> = {
  pending_payment: 'Menunggu Pembayaran',
  paid: 'Lunas',
  processing: 'Diproses',
  shipped: 'Dikirim',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
}

export const statusStyles: Record<OrderStatus, string> = {
  pending_payment: 'bg-amber-50 text-amber-700 ring-amber-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  processing: 'bg-sky-50 text-sky-700 ring-sky-200',
  shipped: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  completed: 'bg-stone-100 text-stone-700 ring-stone-200',
  cancelled: 'bg-red-50 text-red-700 ring-red-200',
}

export const paymentLabels: Record<string, string> = {
  transfer_bca: 'Transfer Bank BCA',
  klik_bca: 'Klik BCA',
  cod: 'Bayar di Tempat (COD)',
}

export const genderLabels: Record<string, string> = {
  men: 'Pria',
  women: 'Wanita',
  unisex: 'Unisex',
}

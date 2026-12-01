import type { ReactNode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage'

const { updateOrderStatusMock, mockOrder } = vi.hoisted(() => ({
  updateOrderStatusMock: vi.fn(),
  mockOrder: {
    id: 9,
    order_number: 'FH-20261126-TEST01',
    status: 'pending_payment',
    subtotal: 180000,
    discount_amount: 20000,
    shipping_fee: 20000,
    total_amount: 200000,
    currency: 'IDR',
    recipient_name: 'Pelanggan Uji',
    phone: '081234567890',
    address_text: 'Jalan Mawar No. 12, Jakarta Selatan',
    city: 'Jakarta',
    postal_code: '12910',
    payment_method: 'transfer_bca',
    notes: null,
    placed_at: '2026-11-26T10:00:00',
    items: [],
    payment: {
      id: 4,
      order_id: 9,
      method: 'transfer_bca',
      amount: 200000,
      status: 'pending',
      paid_at: null,
    },
  },
}))

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useQuery: ({ queryKey }: { queryKey: unknown[] }) => ({
    isLoading: false,
    data: queryKey[1] === 'orders' ? { data: [mockOrder] } : { data: mockOrder },
  }),
}))

vi.mock('@/services/admin', () => ({
  adminApi: {
    orders: vi.fn(),
    orderDetail: vi.fn(),
    updateOrderStatus: updateOrderStatusMock,
  },
}))

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open }: { children: ReactNode; open: boolean }) => (open ? <div>{children}</div> : null),
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
}))

vi.mock('@/components/ui/select', () => ({
  Select: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectItem: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  SelectTrigger: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectValue: () => <span>Status</span>,
}))

describe('AdminOrdersPage', () => {
  beforeEach(() => {
    updateOrderStatusMock.mockReset()
  })

  it('tidak menawarkan status Lunas atau konfirmasi pembayaran manual', () => {
    render(<AdminOrdersPage />)

    expect(screen.queryByText('Lunas')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Lihat detail' }))

    expect(screen.getByText(/Status Lunas hanya diubah oleh callback pembayaran bertanda tangan/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Konfirmasi Pembayaran Diterima/i })).not.toBeInTheDocument()
  })
})

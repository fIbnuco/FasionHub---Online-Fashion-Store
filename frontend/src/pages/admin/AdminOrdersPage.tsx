import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { adminApi } from '@/services/admin'
import { useUiStore } from '@/store/ui'
import type { Order, OrderStatus } from '@/types'
import { formatDate, formatPrice, paymentLabels, statusLabels, statusStyles } from '@/utils/format'
import { errorMessage } from '@/utils/error'

const statuses: OrderStatus[] = ['pending_payment', 'processing', 'shipped', 'completed', 'cancelled']

function statusOptions(status: OrderStatus): OrderStatus[] {
  return status === 'paid' ? ['paid', 'processing', 'shipped', 'completed', 'cancelled'] : statuses
}

export function AdminOrdersPage() {
  const queryClient = useQueryClient()
  const notify = useUiStore((state) => state.notify)
  const orders = useQuery({ queryKey: ['admin', 'orders'], queryFn: adminApi.orders })
  const [detailId, setDetailId] = useState<number | null>(null)
  const detail = useQuery({
    queryKey: ['admin', 'order', detailId],
    queryFn: () => adminApi.orderDetail(detailId as number),
    enabled: detailId !== null,
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) => adminApi.updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'order', detailId] })
      notify({ variant: 'success', title: 'Status pesanan diperbarui.' })
    },
    onError: (error) => notify({ variant: 'error', title: 'Gagal', description: errorMessage(error) }),
  })

  return (
    <div>
      <p className="eyebrow">Penjualan</p>
      <h1 className="section-title mt-2">Pesanan Masuk</h1>

      <div className="surface mt-6 overflow-hidden">
        {orders.isLoading ? (
          <div className="space-y-3 p-5">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : orders.data?.data.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">Belum ada pesanan masuk.</p>
        ) : (
          <div className="thin-scrollbar overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-stone-50 text-[11px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3">No. Pesanan</th><th className="px-4 py-3">Penerima</th>
                  <th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Ubah Status</th><th className="px-4 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.data?.data.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold">{order.order_number}</p>
                      <p className="text-xs text-muted">{formatDate(order.placed_at)}</p>
                    </td>
                    <td className="px-4 py-3"><p className="font-medium">{order.recipient_name}</p><p className="text-xs text-muted">{order.city}</p></td>
                    <td className="px-4 py-3 font-semibold">{formatPrice(order.total_amount)}</td>
                    <td className="px-4 py-3"><Badge className={statusStyles[order.status]}>{statusLabels[order.status]}</Badge></td>
                    <td className="px-4 py-3">
                      <Select value={order.status} onValueChange={(value) => updateStatus.mutate({ id: order.id, status: value as OrderStatus })}>
                        <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                        <SelectContent>{statusOptions(order.status).map((status) => <SelectItem key={status} value={status}>{statusLabels[status]}</SelectItem>)}</SelectContent>
                      </Select>
                    </td>
                    <td className="px-4 py-3"><Button variant="ghost" size="icon" onClick={() => setDetailId(order.id)} aria-label="Lihat detail"><Eye className="h-4 w-4" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={detailId !== null} onOpenChange={(open) => !open && setDetailId(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Detail Pesanan</DialogTitle></DialogHeader>
          {detail.isLoading && <Skeleton className="h-64" />}
          {detail.data?.data && <OrderDetail order={detail.data.data} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function OrderDetail({ order }: { order: Order }) {
  return (
    <div className="space-y-5 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono font-bold">{order.order_number}</span>
        <Badge className={statusStyles[order.status]}>{statusLabels[order.status]}</Badge>
      </div>
      <div className="space-y-2">
        {order.items?.map((item) => (
          <div key={item.id} className="flex justify-between gap-3 rounded-lg bg-stone-50 p-3">
            <span>{item.product_name} <span className="text-muted">({item.size}/{item.color} · {item.quantity}x)</span></span>
            <span className="font-semibold">{formatPrice(item.line_total)}</span>
          </div>
        ))}
      </div>
      <div className="space-y-1.5 border-t border-stone-100 pt-4">
        <p className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatPrice(order.subtotal)}</span></p>
        <p className="flex justify-between"><span className="text-muted">Ongkir</span><span>{formatPrice(order.shipping_fee)}</span></p>
        <p className="flex justify-between font-bold"><span>Total</span><span className="text-accent">{formatPrice(order.total_amount)}</span></p>
      </div>
      <div className="rounded-lg border border-stone-200 p-3 text-xs">
        <p><span className="font-semibold">Penerima:</span> {order.recipient_name} · {order.phone}</p>
        <p className="mt-1"><span className="font-semibold">Alamat:</span> {order.address_text}, {order.city} {order.postal_code}</p>
        <p className="mt-1"><span className="font-semibold">Metode:</span> {paymentLabels[order.payment_method] ?? order.payment_method}</p>
        {order.payment && <p className="mt-1"><span className="font-semibold">Pembayaran:</span> {order.payment.status}</p>}
      </div>
      {order.status === 'pending_payment' && (
        <p className="text-xs text-muted">
          Status Lunas hanya diubah oleh callback pembayaran bertanda tangan. Konfirmasi manual dinonaktifkan.
        </p>
      )}
    </div>
  )
}

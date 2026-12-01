import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useParams } from 'react-router-dom'
import { CheckCircle2, Clock3, Package } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { ordersApi } from '@/services/orders'
import { formatDate, formatPrice, paymentLabels, statusLabels, statusStyles } from '@/utils/format'
import type { Order } from '@/types'
import { errorMessage } from '@/utils/error'

export function OrderConfirmationPage() {
  const { orderNumber = '' } = useParams()
  const location = useLocation()
  const stateOrder = (location.state as { order?: Order } | null)?.order
  const query = useQuery({
    queryKey: ['order', orderNumber],
    queryFn: () => ordersApi.detail(orderNumber),
    enabled: !stateOrder,
  })
  const order = stateOrder ?? query.data?.data

  if (!order) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display text-2xl font-semibold">Memuat pesanan...</h1>
        {query.isError && <p className="mt-2 text-sm text-red-600">{errorMessage(query.error)}</p>}
      </div>
    )
  }

  return (
    <div className="container-page max-w-3xl py-12">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-semibold">Pesanan berhasil dibuat</h1>
        <p className="mt-2 text-sm text-muted">Terima kasih! Simpan nomor pesanan Anda untuk pengecekan status.</p>
        <div className="mt-5 inline-flex flex-col items-center rounded-xl border border-stone-200 bg-white px-6 py-3">
          <span className="text-[11px] uppercase tracking-widest text-muted">Nomor Pesanan</span>
          <span className="font-mono text-lg font-bold tracking-wide text-accent">{order.order_number}</span>
        </div>
      </div>

      <Card className="mt-8">
        <CardContent className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge className={statusStyles[order.status]}>{statusLabels[order.status]}</Badge>
            <span className="text-xs text-muted">{formatDate(order.placed_at)}</span>
          </div>
          <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            <Clock3 className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              Menunggu konfirmasi pembayaran oleh admin. Jangan mengirim uang sebelum instruksi resmi tersedia di halaman pesanan.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-bold">Detail pesanan</h2>
            <div className="mt-3 space-y-3">
              {order.items?.map((item) => (
                <div key={item.id} className="flex justify-between gap-4 text-sm">
                  <span>{item.product_name} <span className="text-muted">({item.size}/{item.color} · {item.quantity}x)</span></span>
                  <span className="font-semibold">{formatPrice(item.line_total)}</span>
                </div>
              ))}
            </div>
          </div>
          <Separator />
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Ongkos kirim</span><span>{formatPrice(order.shipping_fee)}</span></div>
            <div className="flex justify-between text-base font-bold"><span>Total pembayaran</span><span className="text-accent">{formatPrice(order.total_amount)}</span></div>
          </div>
          <div className="grid gap-3 rounded-xl bg-stone-50 p-4 text-xs text-muted sm:grid-cols-2">
            <p><span className="font-semibold text-ink">Metode:</span> {paymentLabels[order.payment_method] ?? order.payment_method}</p>
            <p><span className="font-semibold text-ink">Penerima:</span> {order.recipient_name}</p>
            <p className="sm:col-span-2"><span className="font-semibold text-ink">Alamat:</span> {order.address_text}, {order.city} {order.postal_code}</p>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild><Link to="/orders"><Package className="h-4 w-4" /> Lihat Pesanan Saya</Link></Button>
        <Button asChild variant="outline"><Link to="/catalog">Lanjut Belanja</Link></Button>
      </div>
    </div>
  )
}

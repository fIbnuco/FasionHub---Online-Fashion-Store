import { useQuery } from '@tanstack/react-query'
import { Boxes, ClipboardList, DollarSign, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { adminApi } from '@/services/admin'
import { formatDate, formatPrice, statusLabels, statusStyles } from '@/utils/format'
import { errorMessage } from '@/utils/error'

const cards = [
  { key: 'products', label: 'Total produk', icon: Boxes },
  { key: 'customers', label: 'Pelanggan', icon: Users },
  { key: 'orders', label: 'Pesanan', icon: ClipboardList },
  { key: 'revenue', label: 'Pendapatan', icon: DollarSign },
] as const

export function AdminDashboardPage() {
  const query = useQuery({ queryKey: ['admin', 'overview'], queryFn: adminApi.overview })

  if (query.isLoading) {
    return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>
  }
  if (query.isError) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(query.error)}</p>

  const data = query.data?.data
  return (
    <div>
      <div>
        <p className="eyebrow">Ringkasan</p>
        <h1 className="section-title mt-2">Dashboard Toko</h1>
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ key, label, icon: Icon }) => (
          <Card key={key}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>
                <Icon className="h-5 w-5 text-accent" />
              </div>
              <p className="mt-4 font-display text-3xl font-semibold">
                {key === 'revenue' ? formatPrice(data?.revenue ?? 0) : (data?.[key] ?? 0)}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardContent className="p-5">
            <h2 className="font-display text-lg font-semibold">Pesanan terbaru</h2>
            <div className="mt-4 space-y-3">
              {data?.recent_orders.length === 0 && <p className="text-sm text-muted">Belum ada pesanan.</p>}
              {data?.recent_orders.map((order) => (
                <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-100 px-3 py-2.5">
                  <div>
                    <p className="font-mono text-xs font-semibold">{order.order_number}</p>
                    <p className="text-xs text-muted">{formatDate(order.placed_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={statusStyles[order.status]}>{statusLabels[order.status]}</Badge>
                    <span className="text-sm font-semibold">{formatPrice(order.total_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <h2 className="font-display text-lg font-semibold">Peringatan stok</h2>
            <p className="mt-4 text-4xl font-bold text-accent">{data?.low_stock_variants ?? 0}</p>
            <p className="mt-2 text-sm text-muted">Varian dengan stok kurang dari 5 pcs. Perbarui stok melalui halaman Produk & Stok.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

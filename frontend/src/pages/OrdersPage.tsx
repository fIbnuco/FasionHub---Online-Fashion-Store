import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { PackageOpen } from 'lucide-react'
import { EmptyState } from '@/components/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ordersApi } from '@/services/orders'
import { formatDate, formatPrice, statusLabels, statusStyles } from '@/utils/format'
import { errorMessage } from '@/utils/error'

export function OrdersPage() {
  const navigate = useNavigate()
  const query = useQuery({ queryKey: ['orders'], queryFn: ordersApi.list })

  return (
    <div className="container-page py-10">
      <p className="eyebrow">Akun Saya</p>
      <h1 className="section-title mt-2">Riwayat Pesanan</h1>
      <p className="mt-2 text-sm text-muted">Pantau status pesanan dan lihat ringkasan transaksi Anda.</p>

      <div className="mt-8 space-y-4">
        {query.isLoading && Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-32 w-full" />)}
        {query.isError && <EmptyState title="Gagal memuat pesanan" description={errorMessage(query.error)} actionLabel="Coba lagi" onAction={() => query.refetch()} />}
        {query.data?.data.length === 0 && (
          <EmptyState
            title="Belum ada pesanan"
            description="Pesanan Anda akan muncul di sini setelah checkout."
            actionLabel="Mulai belanja"
            onAction={() => navigate('/catalog')}
            icon={<PackageOpen className="h-5 w-5" />}
          />
        )}
        {query.data?.data.map((order) => (
          <div key={order.id} className="surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-sm font-bold">{order.order_number}</p>
                <p className="mt-1 text-xs text-muted">{formatDate(order.placed_at)} · {order.payment_method}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge className={statusStyles[order.status]}>{statusLabels[order.status]}</Badge>
                <span className="font-semibold text-accent">{formatPrice(order.total_amount)}</span>
              </div>
            </div>
            <div className="mt-4 flex justify-end border-t border-stone-100 pt-4">
              <Button asChild variant="outline" size="sm">
                <Link to={`/order/${order.order_number}`} state={{ order }}>Lihat Detail</Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react'
import { EmptyState } from '@/components/empty-state'
import { QuantityStepper } from '@/components/quantity-stepper'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { syncCart } from '@/services/cart'
import { useAuthStore } from '@/store/auth'
import { selectCartCount, selectCartSubtotal, useCartStore } from '@/store/cart'
import { useUiStore } from '@/store/ui'
import { formatPrice } from '@/utils/format'
import { errorMessage } from '@/utils/error'

export function CartPage() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const lines = useCartStore((state) => state.lines)
  const setQuantity = useCartStore((state) => state.setQuantity)
  const remove = useCartStore((state) => state.remove)
  const replace = useCartStore((state) => state.replace)
  const count = useCartStore(selectCartCount)
  const subtotal = useCartStore(selectCartSubtotal)
  const notify = useUiStore((state) => state.notify)
  const shipping = subtotal >= 500000 || subtotal === 0 ? 0 : 20000

  const sync = useMutation({
    mutationFn: () => {
      const current = useCartStore.getState().lines
      return syncCart(current.map((line) => ({ variant_id: line.variant_id, quantity: line.quantity })))
    },
    onSuccess: (response) => replace(response.data),
    onError: (error) => notify({ variant: 'error', title: 'Sinkronisasi gagal', description: errorMessage(error) }),
  })

  const updateQuantity = (variantId: number, quantity: number) => {
    setQuantity(variantId, quantity)
    if (user) sync.mutate()
  }

  const removeLine = (variantId: number) => {
    remove(variantId)
    if (user) sync.mutate()
    notify({ variant: 'info', title: 'Produk dihapus dari keranjang.' })
  }

  if (lines.length === 0) {
    return (
      <div className="container-page py-14">
        <h1 className="section-title">Keranjang Belanja</h1>
        <div className="mt-8">
          <EmptyState
            title="Keranjang masih kosong"
            description="Yuk, isi dengan produk favorit Anda dari katalog FashionHub."
            actionLabel="Mulai belanja"
            onAction={() => navigate('/catalog')}
            icon={<ShoppingBag className="h-5 w-5" />}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="container-page py-10">
      <h1 className="section-title">Keranjang Belanja</h1>
      <p className="mt-2 text-sm text-muted">{count} item dalam keranjang Anda.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {lines.map((line) => (
            <div key={line.variant_id} className="surface flex gap-4 p-4">
              <Link to={`/product/${line.product_slug}`} className="h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                {line.image_url && <img src={line.image_url} alt={line.product_name} className="h-full w-full object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link to={`/product/${line.product_slug}`} className="text-sm font-semibold hover:text-accent">
                      {line.product_name}
                    </Link>
                    <p className="mt-1 text-xs text-muted">{line.size} · {line.color} · {line.sku}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLine(line.variant_id)}
                    className="rounded-lg p-2 text-stone-400 transition hover:bg-red-50 hover:text-red-600"
                    aria-label={`Hapus ${line.product_name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                  <QuantityStepper
                    value={line.quantity}
                    max={Math.max(1, line.available_stock)}
                    onChange={(value) => updateQuantity(line.variant_id, value)}
                  />
                  <div className="text-right">
                    <p className="text-sm font-bold text-accent">{formatPrice(line.line_total)}</p>
                    <p className="text-[11px] text-muted">{formatPrice(line.unit_price)} / pcs</p>
                  </div>
                </div>
                {line.quantity >= line.available_stock && (
                  <p className="mt-2 text-[11px] text-amber-700">Sudah mencapai batas stok yang tersedia.</p>
                )}
              </div>
            </div>
          ))}
          <Button asChild variant="link" className="px-0">
            <Link to="/catalog">Lanjut belanja <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>

        <aside className="surface sticky top-28 h-fit p-5">
          <h2 className="font-display text-lg font-semibold">Ringkasan belanja</h2>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted">Subtotal ({count} item)</span><span>{formatPrice(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Estimasi ongkir</span><span>{shipping === 0 ? 'Gratis' : formatPrice(shipping)}</span></div>
            <Separator />
            <div className="flex justify-between text-base font-bold"><span>Total</span><span className="text-accent">{formatPrice(subtotal + shipping)}</span></div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Total final dihitung ulang backend saat checkout berdasarkan harga dan stok terkini.
          </p>
          <Button className="mt-5 w-full" size="lg" onClick={() => navigate('/checkout')}>
            Lanjut ke Checkout
          </Button>
        </aside>
      </div>
    </div>
  )
}

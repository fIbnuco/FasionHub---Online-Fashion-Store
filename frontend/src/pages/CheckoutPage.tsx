import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { CreditCard, MapPin, ShieldCheck } from 'lucide-react'
import { EmptyState } from '@/components/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { authApi } from '@/services/auth'
import { syncCart } from '@/services/cart'
import { ordersApi, type OrderPayload } from '@/services/orders'
import { useAuthStore } from '@/store/auth'
import { selectCartSubtotal, useCartStore } from '@/store/cart'
import { useUiStore } from '@/store/ui'
import { formatPrice, paymentLabels } from '@/utils/format'
import { errorMessage } from '@/utils/error'

const methods = ['transfer_bca', 'klik_bca', 'cod'] as const

const emptyAddress = {
  label: 'Rumah',
  recipient_name: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  postal_code: '',
  detail: '',
}

export function CheckoutPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const lines = useCartStore((state) => state.lines)
  const clearCart = useCartStore((state) => state.clear)
  const subtotal = useCartStore(selectCartSubtotal)
  const notify = useUiStore((state) => state.notify)
  const [mode, setMode] = useState<'saved' | 'new'>('saved')
  const [addressId, setAddressId] = useState<number | ''>('')
  const [form, setForm] = useState(emptyAddress)
  const [paymentMethod, setPaymentMethod] = useState<(typeof methods)[number]>('transfer_bca')
  const [notes, setNotes] = useState('')

  const addresses = useQuery({
    queryKey: ['addresses'],
    queryFn: authApi.addresses,
    enabled: Boolean(user),
  })

  useEffect(() => {
    const list = addresses.data?.data ?? []
    if (list.length === 0) {
      setMode('new')
      return
    }
    const selected = list.find((item) => item.is_default) ?? list[0]
    setAddressId(selected.id)
    setMode('saved')
  }, [addresses.data])

  const placeOrder = useMutation({
    mutationFn: async (payload: OrderPayload) => {
      await syncCart(lines.map((line) => ({ variant_id: line.variant_id, quantity: line.quantity })))
      return ordersApi.create(payload)
    },
    onSuccess: (response) => {
      clearCart()
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['cart'] })
      notify({ variant: 'success', title: 'Pesanan berhasil dibuat', description: response.data.order_number })
      navigate(`/order/${response.data.order_number}`, { state: { order: response.data } })
    },
    onError: (error) => {
      notify({ variant: 'error', title: 'Pesanan gagal dibuat', description: errorMessage(error) })
    },
  })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (mode === 'saved' && !addressId) {
      notify({ variant: 'error', title: 'Pilih alamat pengiriman terlebih dahulu.' })
      return
    }
    const payload: OrderPayload =
      mode === 'saved'
        ? { address_id: Number(addressId), payment_method: paymentMethod, notes: notes || undefined }
        : { ...form, payment_method: paymentMethod, notes: notes || undefined }
    placeOrder.mutate(payload)
  }

  if (lines.length === 0) {
    return (
      <div className="container-page py-14">
        <h1 className="section-title">Checkout</h1>
        <div className="mt-8">
          <EmptyState
            title="Tidak ada produk untuk di-checkout"
            description="Tambahkan produk ke keranjang terlebih dahulu."
            actionLabel="Lihat katalog"
            onAction={() => navigate('/catalog')}
          />
        </div>
      </div>
    )
  }

  const shipping = subtotal >= 500000 ? 0 : 20000 + (paymentMethod === 'cod' ? 5000 : 0)

  return (
    <div className="container-page py-10">
      <h1 className="section-title">Checkout</h1>
      <p className="mt-2 text-sm text-muted">Lengkapi alamat dan metode pembayaran Anda.</p>

      <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="surface p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-semibold">Alamat pengiriman</h2>
            </div>
            <div className="mt-5 flex gap-2">
              <Button type="button" size="sm" variant={mode === 'saved' ? 'default' : 'outline'} onClick={() => setMode('saved')} disabled={!addresses.data?.data.length}>
                Gunakan alamat tersimpan
              </Button>
              <Button type="button" size="sm" variant={mode === 'new' ? 'default' : 'outline'} onClick={() => setMode('new')}>
                Alamat baru
              </Button>
            </div>

            {mode === 'saved' ? (
              <div className="mt-4 space-y-3">
                {addresses.isLoading && <p className="text-sm text-muted">Memuat alamat...</p>}
                {addresses.data?.data.map((address) => (
                  <label
                    key={address.id}
                    className={`block cursor-pointer rounded-xl border p-4 transition ${addressId === address.id ? 'border-accent bg-accent-light/40' : 'border-stone-200 hover:border-stone-300'}`}
                  >
                    <div className="flex items-center gap-3">
                      <input type="radio" name="address" checked={addressId === address.id} onChange={() => setAddressId(address.id)} className="accent-accent" />
                      <div>
                        <p className="flex items-center gap-2 text-sm font-semibold">
                          {address.label} {address.is_default && <Badge variant="neutral">Utama</Badge>}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {address.recipient_name} · {address.phone}<br />
                          {address.detail}, {address.district}, {address.city}, {address.province} {address.postal_code}
                        </p>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="label">Label alamat</Label><Input id="label" required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></div>
                <div><Label htmlFor="recipient">Nama penerima</Label><Input id="recipient" required minLength={2} value={form.recipient_name} onChange={(e) => setForm({ ...form, recipient_name: e.target.value })} /></div>
                <div><Label htmlFor="phone">Nomor telepon</Label><Input id="phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div><Label htmlFor="province">Provinsi</Label><Input id="province" required value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} /></div>
                <div><Label htmlFor="city">Kota</Label><Input id="city" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                <div><Label htmlFor="district">Kecamatan</Label><Input id="district" required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></div>
                <div><Label htmlFor="postal">Kode pos</Label><Input id="postal" required value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} /></div>
                <div className="sm:col-span-2"><Label htmlFor="detail">Alamat lengkap</Label><Textarea id="detail" required value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} /></div>
              </div>
            )}
          </section>

          <section className="surface p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-semibold">Metode pembayaran</h2>
            </div>
            <div className="mt-5 space-y-3">
              {methods.map((method) => (
                <label
                  key={method}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${paymentMethod === method ? 'border-accent bg-accent-light/40' : 'border-stone-200 hover:border-stone-300'}`}
                >
                  <input type="radio" name="payment" checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="accent-accent" />
                  <div>
                    <p className="text-sm font-semibold">{paymentLabels[method]}</p>
                    <p className="text-xs text-muted">
                      {method === 'cod' ? 'Bayar saat pesanan diterima (+ Rp 5.000)' : 'Konfirmasi pembayaran dilakukan oleh admin.'}
                    </p>
                  </div>
                </label>
              ))}
            </div>
            <div className="mt-5">
              <Label htmlFor="notes">Catatan pesanan (opsional)</Label>
              <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Contoh: kirim pada jam 10.00" />
            </div>
          </section>
        </div>

        <aside className="surface sticky top-28 h-fit p-5">
          <h2 className="font-display text-lg font-semibold">Ringkasan pesanan</h2>
          <div className="mt-4 space-y-3">
            {lines.map((line) => (
              <div key={line.variant_id} className="flex gap-3">
                <div className="h-14 w-12 shrink-0 overflow-hidden rounded-md bg-stone-100">
                  {line.image_url && <img src={line.image_url} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-xs font-semibold">{line.product_name}</p>
                  <p className="text-[11px] text-muted">{line.size}/{line.color} · {line.quantity}x</p>
                </div>
                <p className="text-xs font-semibold">{formatPrice(line.line_total)}</p>
              </div>
            ))}
          </div>
          <Separator className="my-4" />
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatPrice(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Ongkos kirim</span><span>{shipping === 0 ? 'Gratis' : formatPrice(shipping)}</span></div>
            <div className="flex justify-between font-bold"><span>Total</span><span className="text-accent">{formatPrice(subtotal + shipping)}</span></div>
          </div>
          <Button type="submit" size="lg" className="mt-5 w-full" disabled={placeOrder.isPending}>
            {placeOrder.isPending ? 'Memproses pesanan...' : 'Buat Pesanan'}
          </Button>
          <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            Status pembayaran akan ditentukan backend. Pesanan baru dibuat dengan status menunggu pembayaran.
          </p>
        </aside>
      </form>
    </div>
  )
}

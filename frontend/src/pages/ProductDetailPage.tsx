import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, Heart, ShoppingBag, Truck } from 'lucide-react'
import { ProductCard } from '@/components/product-card'
import { QuantityStepper } from '@/components/quantity-stepper'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ProductCardSkeleton } from '@/components/ui/skeleton'
import { fetchProduct } from '@/services/catalog'
import { selectCartCount, useCartStore } from '@/store/cart'
import { useUiStore } from '@/store/ui'
import { formatPrice } from '@/utils/format'
import { errorMessage } from '@/utils/error'

export function ProductDetailPage() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const query = useQuery({ queryKey: ['product', slug], queryFn: () => fetchProduct(slug) })
  const product = query.data?.data
  const addToCart = useCartStore((state) => state.add)
  const cartCount = useCartStore(selectCartCount)
  const notify = useUiStore((state) => state.notify)

  const [activeImage, setActiveImage] = useState(0)
  const [color, setColor] = useState('')
  const [size, setSize] = useState('')
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    const first = product?.variants?.find((variant) => variant.stock > 0) ?? product?.variants?.[0]
    if (first) {
      setColor(first.color)
      setSize(first.stock > 0 ? first.size : '')
    }
    setActiveImage(0)
    setQuantity(1)
  }, [product?.id])

  const variantsForColor = useMemo(
    () => product?.variants?.filter((variant) => variant.color === color) ?? [],
    [product?.variants, color],
  )
  const selectedVariant = variantsForColor.find((variant) => variant.size === size)
  const maxQuantity = selectedVariant?.stock ?? 0
  const colors = useMemo(
    () => Array.from(new Set(product?.variants?.map((variant) => variant.color) ?? [])),
    [product?.variants],
  )

  const chooseColor = (nextColor: string) => {
    setColor(nextColor)
    const available = variantsForColor.find((variant) => variant.color === nextColor && variant.stock > 0)
      ?? product?.variants?.find((variant) => variant.color === nextColor)
    setSize(available?.stock ? available.size : '')
    setQuantity(1)
  }

  const addCurrent = (buyNow = false) => {
    if (!product || !selectedVariant || maxQuantity === 0) return
    addToCart(
      {
        variant_id: selectedVariant.id,
        product_id: product.id,
        product_slug: product.slug,
        product_name: product.name,
        image_url: product.images[0]?.url ?? null,
        size: selectedVariant.size,
        color: selectedVariant.color,
        color_hex: selectedVariant.color_hex,
        sku: selectedVariant.sku,
        unit_price: selectedVariant.price,
        available_stock: selectedVariant.stock,
      },
      quantity,
    )
    notify({
      variant: 'success',
      title: 'Ditambahkan ke keranjang',
      description: `${product.name} · ${selectedVariant.size}/${selectedVariant.color} (${quantity})`,
    })
    if (buyNow) navigate('/checkout')
  }

  if (query.isLoading) {
    return (
      <div className="container-page grid gap-10 py-12 lg:grid-cols-2">
        <ProductCardSkeleton />
        <div className="space-y-4"><ProductCardSkeleton /><ProductCardSkeleton /></div>
      </div>
    )
  }
  if (query.isError || !product) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="font-display text-2xl font-semibold">Produk tidak ditemukan</h1>
        <p className="mt-2 text-sm text-muted">{errorMessage(query.error)}</p>
        <Button asChild className="mt-6"><Link to="/catalog">Kembali ke katalog</Link></Button>
      </div>
    )
  }

  const image = product.images[activeImage]?.url ?? product.images[0]?.url
  const isSoldOut = !product.variants?.some((variant) => variant.stock > 0)

  return (
    <div className="container-page py-8">
      <nav className="mb-6 flex items-center gap-1 text-xs text-muted" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-accent">Beranda</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to="/catalog" className="hover:text-accent">Katalog</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-stone-100">
            {image ? (
              <img src={image} alt={product.name} className="h-full w-full object-cover animate-fade-in" />
            ) : (
              <div className="flex h-full items-center justify-center text-muted">Tanpa gambar</div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {product.images.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`Lihat gambar ${index + 1}`}
                  className={`h-20 w-16 overflow-hidden rounded-lg border-2 transition ${index === activeImage ? 'border-accent' : 'border-transparent opacity-70 hover:opacity-100'}`}
                >
                  <img src={item.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="animate-fade-up">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{product.category?.name ?? 'Fashion'}</Badge>
            {product.is_featured && <Badge variant="neutral">Pilihan pelanggan</Badge>}
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold leading-tight sm:text-4xl">{product.name}</h1>
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-2xl font-bold text-accent">{formatPrice(product.price)}</span>
            {product.discount_percent > 0 && (
              <>
                <span className="text-sm text-stone-400 line-through">{formatPrice(product.base_price)}</span>
                <Badge variant="warning">Hemat {product.discount_percent}%</Badge>
              </>
            )}
          </div>

          <p className="mt-6 text-sm leading-relaxed text-muted">{product.description}</p>

          <div className="mt-7">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold">Warna: <span className="font-normal text-muted">{color || '-'}</span></p>
            </div>
            <div className="flex flex-wrap gap-2">
              {colors.map((option) => {
                const hex = product.variants?.find((variant) => variant.color === option)?.color_hex
                const available = product.variants?.some((variant) => variant.color === option && variant.stock > 0)
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={!available}
                    onClick={() => chooseColor(option)}
                    className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${color === option ? 'border-accent bg-accent-light font-semibold text-accent' : 'border-stone-300'} ${!available ? 'cursor-not-allowed opacity-40' : 'hover:border-accent'}`}
                  >
                    <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: hex }} />
                    {option}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold">Ukuran: <span className="font-normal text-muted">{size || 'Pilih ukuran'}</span></p>
              <button type="button" className="text-xs text-accent hover:underline">Panduan ukuran</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {variantsForColor.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  disabled={variant.stock === 0}
                  onClick={() => { setSize(variant.size); setQuantity(1) }}
                  className={`h-10 min-w-11 rounded-lg border px-3 text-sm font-medium transition ${size === variant.size ? 'border-accent bg-accent text-white' : 'border-stone-300 hover:border-accent'} ${variant.stock === 0 ? 'cursor-not-allowed bg-stone-100 text-stone-300 line-through' : ''}`}
                >
                  {variant.size}
                </button>
              ))}
            </div>
            {selectedVariant && (
              <p className="mt-2 text-xs text-muted">
                {selectedVariant.stock > 0 ? `Stok tersedia: ${selectedVariant.stock} pcs` : 'Ukuran ini habis'}
              </p>
            )}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <QuantityStepper value={quantity} max={Math.max(1, maxQuantity)} onChange={setQuantity} />
            <Button className="flex-1" disabled={!selectedVariant || maxQuantity === 0 || isSoldOut} onClick={() => addCurrent(false)}>
              <ShoppingBag className="h-4 w-4" /> Tambah ke Keranjang
            </Button>
            <Button variant="outline" disabled={!selectedVariant || maxQuantity === 0 || isSoldOut} onClick={() => addCurrent(true)}>
              Beli Sekarang
            </Button>
          </div>
          {isSoldOut && <p className="mt-3 text-sm font-medium text-red-600">Maaf, semua varian sedang habis.</p>}

          <div className="mt-7 grid gap-3 rounded-xl bg-stone-50 p-4 text-xs text-muted sm:grid-cols-2">
            <p><Truck className="mr-2 inline h-4 w-4 text-accent" />Gratis ongkir di atas Rp 500.000</p>
            <p><Heart className="mr-2 inline h-4 w-4 text-accent" />Produk pilihan dengan kualitas terjamin</p>
            {product.material && <p>Bahan: {product.material}</p>}
            {product.care_instructions && <p>Perawatan: {product.care_instructions}</p>}
          </div>
          <p className="mt-4 text-xs text-muted">Item di keranjang: {cartCount}</p>
        </div>
      </div>

      {product.related && product.related.length > 0 && (
        <section className="mt-16">
          <h2 className="section-title">Produk terkait</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4">
            {product.related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}
    </div>
  )
}

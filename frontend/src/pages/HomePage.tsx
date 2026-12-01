import { Link } from 'react-router-dom'
import { ArrowRight, PackageCheck, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { ProductCard } from '@/components/product-card'
import { ProductCardSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useCategories, useProducts } from '@/hooks/useCatalog'
import { errorMessage } from '@/utils/error'

const advantages = [
  { icon: Truck, title: 'Pengiriman cepat', text: 'Dikirim dari Jakarta ke seluruh Indonesia.' },
  { icon: ShieldCheck, title: 'Kualitas terjamin', text: 'Setiap produk diperiksa sebelum dikirim.' },
  { icon: RotateCcw, title: 'Tukar size mudah', text: 'Bantu tukar ukuran dalam 7 hari.' },
  { icon: PackageCheck, title: 'Pesanan transparan', text: 'Pantau status pesanan dari akun Anda.' },
]

export function HomePage() {
  const categories = useCategories()
  const newest = useProducts({ per_page: 8, sort: 'newest' })
  const popular = useProducts({ per_page: 4, sort: 'popular' })

  return (
    <div>
      <section className="container-page grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
        <div className="animate-fade-up">
          <p className="eyebrow">Koleksi Musim Ini</p>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Gaya sederhana, <span className="italic text-accent">kesan tak terlupakan.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-muted">
            Temukan pakaian pria dan wanita yang dibuat untuk keseharian Anda. Potongan rapi, bahan nyaman, dan detail yang tidak berlebihan.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/catalog">Belanja Koleksi <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/catalog?gender=women">Lihat Koleksi Wanita</Link>
            </Button>
          </div>
          <div className="mt-10 flex gap-8 border-t border-stone-200 pt-6">
            <div><p className="font-display text-2xl font-semibold">12+</p><p className="text-xs text-muted">Produk pilihan</p></div>
            <div><p className="font-display text-2xl font-semibold">4</p><p className="text-xs text-muted">Kategori utama</p></div>
            <div><p className="font-display text-2xl font-semibold">100%</p><p className="text-xs text-muted">Stok real-time</p></div>
          </div>
        </div>
        <div className="relative animate-fade-in">
          <div className="aspect-[4/5] overflow-hidden rounded-[2rem] bg-stone-200">
            <img
              src="https://cdn1-production-images-kly.akamaized.net/ErM9DX8tPGU4f-FJ8HYsBELQslk=/1200x675/smart/filters:quality(75):strip_icc():format(jpeg)/kly-media-production/medias/4188474/original/091059500_1665534878-windah-1.jpg"
              alt="Koleksi fashion pria dan wanita FashionHub"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute -bottom-6 -left-4 w-44 rounded-2xl border border-stone-100 bg-white p-4 shadow-xl sm:left-6">
            <p className="eyebrow">New Arrival</p>
            <p className="mt-1 font-display text-lg font-semibold">Essential Collection</p>
            <p className="mt-1 text-xs text-muted">Mulai Rp 129.000</p>
          </div>
        </div>
      </section>

      <section className="container-page py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Jelajahi</p>
            <h2 className="section-title mt-2">Belanja berdasarkan kategori</h2>
          </div>
          <Link to="/catalog" className="hidden text-sm font-semibold text-accent hover:underline sm:block">
            Semua produk →
          </Link>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {(categories.data?.data.length ? categories.data.data : []).map((category) => (
            <Link
              key={category.id}
              to={`/catalog?category=${category.slug}`}
              className="group overflow-hidden rounded-xl border border-stone-200 bg-white"
            >
              <div className="aspect-square overflow-hidden bg-stone-100">
                {category.image_url && (
                  <img src={category.image_url} alt={category.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                )}
              </div>
              <div className="p-3">
                <p className="text-sm font-semibold group-hover:text-accent">{category.name}</p>
                <p className="text-xs text-muted">{category.product_count ?? 0} produk</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-page py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Baru tiba</p>
            <h2 className="section-title mt-2">Produk terbaru</h2>
          </div>
          <Button asChild variant="link" className="px-0">
            <Link to="/catalog?sort=newest">Lihat semuanya <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
        {newest.isLoading ? (
          <div className="mt-7 grid grid-cols-2 gap-5 md:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => <ProductCardSkeleton key={index} />)}
          </div>
        ) : newest.isError ? (
          <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(newest.error)}</p>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4">
            {newest.data?.data.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </section>

      <section className="container-page py-12">
        <div className="grid gap-6 rounded-3xl bg-ink p-8 text-white lg:grid-cols-[1.4fr_1fr] lg:p-12">
          <div className="grid grid-cols-2 gap-4">
            {popular.isLoading ? (
              Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="aspect-square animate-pulse rounded-xl bg-white/10" />
              ))
            ) : (
              popular.data?.data.slice(0, 4).map((product) => (
                <Link key={product.id} to={`/product/${product.slug}`} className="group relative aspect-square overflow-hidden rounded-xl bg-white/10">
                  <img src={product.images[0]?.url} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  <span className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-ink">{product.name}</span>
                </Link>
              ))
            )}
          </div>
          <div className="flex flex-col justify-center">
            <Badge variant="outline" className="w-fit border-white/30 text-white">Pilihan pelanggan</Badge>
            <h2 className="mt-4 font-display text-3xl font-semibold leading-tight">Potongan terbaik, harga terbaik.</h2>
            <p className="mt-4 text-sm leading-relaxed text-white/70">
              Produk unggulan dengan diskon hingga 20%. Stok terbatas, jadi jangan sampai kehabisan ukuran Anda.
            </p>
            <Button asChild variant="outline" className="mt-6 w-fit border-white bg-white text-ink hover:bg-white/90 hover:text-ink">
              <Link to="/catalog?sort=popular">Belanja Sekarang</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="container-page py-12">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {advantages.map(({ icon: Icon, title, text }) => (
            <div key={title} className="surface p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-light text-accent">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-bold">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

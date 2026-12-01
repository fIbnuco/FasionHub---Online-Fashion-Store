import { useEffect, useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { EmptyState } from '@/components/empty-state'
import { Pagination } from '@/components/pagination'
import { ProductCard } from '@/components/product-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ProductCardSkeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCategories, useProducts } from '@/hooks/useCatalog'
import { useDebounce } from '@/hooks/useDebounce'
import type { ProductFilters } from '@/types'
import { errorMessage } from '@/utils/error'

const sizes = ['S', 'M', 'L', 'XL']
const colors = ['Hitam', 'Putih', 'Navy', 'Sage']

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const categories = useCategories()
  const raw = (key: string) => searchParams.get(key) ?? ''
  const [searchInput, setSearchInput] = useState(raw('search'))
  const debouncedSearch = useDebounce(searchInput, 400)
  const [minPrice, setMinPrice] = useState(raw('min_price'))
  const [maxPrice, setMaxPrice] = useState(raw('max_price'))

  useEffect(() => {
    if (debouncedSearch === raw('search')) return
    const next = new URLSearchParams(searchParams)
    if (debouncedSearch.trim()) next.set('search', debouncedSearch.trim())
    else next.delete('search')
    next.delete('page')
    setSearchParams(next)
  }, [debouncedSearch])

  const setParam = (key: keyof ProductFilters, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, String(value))
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setSearchParams(next)
  }

  const filters: ProductFilters = {
    search: raw('search'),
    category: raw('category'),
    gender: (raw('gender') || undefined) as ProductFilters['gender'],
    size: raw('size'),
    color: raw('color'),
    min_price: raw('min_price') ? Number(raw('min_price')) : undefined,
    max_price: raw('max_price') ? Number(raw('max_price')) : undefined,
    sort: (raw('sort') || 'newest') as ProductFilters['sort'],
    page: raw('page') ? Number(raw('page')) : 1,
  }

  const products = useProducts(filters)
  const activeFilters = [raw('category'), raw('gender'), raw('size'), raw('color'), raw('min_price'), raw('max_price')].filter(Boolean)

  const resetFilters = () => {
    const next = new URLSearchParams()
    if (raw('search')) next.set('search', raw('search'))
    setSearchParams(next)
    setMinPrice('')
    setMaxPrice('')
  }

  const filterPanel = (
    <div className="space-y-7">
      <div>
        <h3 className="mb-3 text-sm font-bold">Kategori</h3>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setParam('category', '')}
            className={`block w-full text-left text-sm transition ${!raw('category') ? 'font-semibold text-accent' : 'text-muted hover:text-ink'}`}
          >
            Semua kategori
          </button>
          {categories.data?.data.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setParam('category', category.slug)}
              className={`block w-full text-left text-sm transition ${raw('category') === category.slug ? 'font-semibold text-accent' : 'text-muted hover:text-ink'}`}
            >
              {category.name} <span className="text-xs text-stone-400">({category.product_count ?? 0})</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-bold">Jenis</h3>
        <div className="flex flex-wrap gap-2">
          {[
            { value: '', label: 'Semua' },
            { value: 'men', label: 'Pria' },
            { value: 'women', label: 'Wanita' },
            { value: 'unisex', label: 'Unisex' },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setParam('gender', option.value)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${raw('gender') === option.value ? 'border-accent bg-accent text-white' : 'border-stone-300 text-stone-600 hover:border-accent'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-bold">Ukuran</h3>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setParam('size', raw('size') === size ? '' : size)}
              className={`h-9 w-9 rounded-lg border text-xs font-semibold transition ${raw('size') === size ? 'border-accent bg-accent text-white' : 'border-stone-300 text-stone-600 hover:border-accent'}`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-bold">Warna</h3>
        <div className="flex flex-wrap gap-2">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setParam('color', raw('color') === color ? '' : color)}
              className={`rounded-lg border px-3 py-1.5 text-xs transition ${raw('color') === color ? 'border-accent bg-accent-light font-semibold text-accent' : 'border-stone-300 text-stone-600 hover:border-accent'}`}
            >
              {color}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-bold">Rentang harga</h3>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Min"
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value)}
          />
          <span className="text-stone-400">–</span>
          <Input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Maks"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="mt-3 w-full"
          onClick={() => {
            setParam('min_price', minPrice)
            const next = new URLSearchParams(searchParams)
            if (minPrice) next.set('min_price', minPrice)
            else next.delete('min_price')
            if (maxPrice) next.set('max_price', maxPrice)
            else next.delete('max_price')
            next.delete('page')
            setSearchParams(next)
          }}
        >
          Terapkan harga
        </Button>
      </div>

      {activeFilters.length > 0 && (
        <Button variant="ghost" size="sm" className="w-full" onClick={resetFilters}>
          Hapus semua filter
        </Button>
      )}
    </div>
  )

  return (
    <div className="container-page py-10">
      <div className="mb-8">
        <p className="eyebrow">Katalog</p>
        <h1 className="section-title mt-2">Temukan gaya Anda</h1>
        <p className="mt-2 text-sm text-muted">Saring berdasarkan kategori, ukuran, warna, dan harga.</p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex h-11 flex-1 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 focus-within:border-accent">
          <Search className="h-4 w-4 text-stone-400" />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Cari nama produk atau kategori..."
            aria-label="Cari produk"
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="gap-2 sm:hidden">
              <SlidersHorizontal className="h-4 w-4" /> Filter
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>Filter Produk</DialogTitle></DialogHeader>
            {filterPanel}
          </DialogContent>
        </Dialog>
        <div className="flex items-center gap-2">
          <Label htmlFor="sort" className="mb-0 hidden shrink-0 sm:block">Urutkan</Label>
          <Select value={filters.sort} onValueChange={(value) => setParam('sort', value)}>
            <SelectTrigger id="sort" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Terbaru</SelectItem>
              <SelectItem value="popular">Paling Unggulan</SelectItem>
              <SelectItem value="price_asc">Harga Terendah</SelectItem>
              <SelectItem value="price_desc">Harga Tertinggi</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex gap-8">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="surface sticky top-28 p-5">{filterPanel}</div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-sm text-muted">
              {products.isLoading ? 'Memuat produk...' : `${products.data?.meta.total ?? 0} produk ditemukan`}
            </p>
            {activeFilters.map((filter) => (
              <Badge key={filter} variant="neutral" className="hidden sm:inline-flex">{filter}</Badge>
            ))}
          </div>

          {products.isLoading ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => <ProductCardSkeleton key={index} />)}
            </div>
          ) : products.isError ? (
            <EmptyState
              title="Gagal memuat produk"
              description={errorMessage(products.error)}
              actionLabel="Coba lagi"
              onAction={() => products.refetch()}
            />
          ) : products.data?.data.length === 0 ? (
            <EmptyState
              title="Produk tidak ditemukan"
              description="Coba kata kunci lain atau hapus sebagian filter."
              actionLabel="Reset filter"
              onAction={resetFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 xl:grid-cols-4">
                {products.data?.data.map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
              <Pagination
                page={filters.page ?? 1}
                totalPages={products.data?.meta.total_pages ?? 1}
                onChange={(page) => setParam('page', String(page))}
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

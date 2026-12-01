import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { formatPrice, genderLabels } from '@/utils/format'
import type { Product } from '@/types'

export function ProductCard({ product }: { product: Product }) {
  const image = product.images[0]
  const soldOut = product.variants ? product.variants.every((variant) => variant.stock === 0) : false

  return (
    <Link to={`/product/${product.slug}`} className="group block animate-fade-up">
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-stone-100">
        {image ? (
          <img
            src={image.url}
            alt={image.alt_text ?? product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-stone-400">Tanpa gambar</div>
        )}
        {product.discount_percent > 0 && (
          <Badge className="absolute left-3 top-3 shadow-sm">-{product.discount_percent}%</Badge>
        )}
        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Badge variant="neutral">Stok habis</Badge>
          </div>
        )}
        <div className="absolute inset-x-3 bottom-3 translate-y-3 rounded-lg bg-white/95 py-2 text-center text-xs font-semibold text-accent opacity-0 shadow-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          Lihat detail
        </div>
      </div>
      <div className="pt-3.5">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
          {product.category?.name ?? 'Fashion'} · {genderLabels[product.gender] ?? product.gender}
        </p>
        <h3 className="mt-1 line-clamp-1 text-sm font-semibold text-ink group-hover:text-accent">
          {product.name}
        </h3>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-sm font-bold text-accent">{formatPrice(product.price)}</span>
          {product.discount_percent > 0 && (
            <span className="text-xs text-stone-400 line-through">{formatPrice(product.base_price)}</span>
          )}
        </div>
      </div>
    </Link>
  )
}

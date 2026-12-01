import { useEffect, useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { adminApi, type ProductPayload, type VariantPayload } from '@/services/admin'
import { useUiStore } from '@/store/ui'
import type { Category, Product } from '@/types'
import { errorMessage } from '@/utils/error'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: Product | null
  categories: Category[]
  onSaved: () => void
}

const emptyVariant: VariantPayload = {
  sku: '', size: 'M', color: 'Hitam', color_hex: '#111111', stock: 5, price_override: null, is_active: true,
}

const emptyProduct: ProductPayload = {
  category_id: 0,
  name: '',
  description: '',
  material: '',
  care_instructions: '',
  gender: 'unisex',
  base_price: 0,
  discount_percent: 0,
  is_featured: false,
  is_active: true,
  images: [],
  variants: [{ ...emptyVariant }],
}

export function ProductForm({ open, onOpenChange, product, categories, onSaved }: Props) {
  const notify = useUiStore((state) => state.notify)
  const [form, setForm] = useState<ProductPayload>(emptyProduct)
  const [imagesText, setImagesText] = useState('')
  const [saving, setSaving] = useState(false)
  const initializedFor = useRef<string | null>(null)

  useEffect(() => {
    if (!open) {
      initializedFor.current = null
      return
    }
    const key = product ? `product-${product.id}` : 'new'
    if (initializedFor.current === key) return
    initializedFor.current = key
    if (product) {
      setForm({
        category_id: product.category?.id ?? categories[0]?.id ?? 0,
        name: product.name,
        description: product.description,
        material: product.material ?? '',
        care_instructions: product.care_instructions ?? '',
        gender: product.gender,
        base_price: product.base_price,
        discount_percent: product.discount_percent,
        is_featured: product.is_featured,
        is_active: product.is_active,
        images: product.images.map((image) => image.url),
        variants: (product.variants ?? []).map((variant) => ({
          id: variant.id,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          color_hex: variant.color_hex,
          stock: variant.stock,
          price_override: variant.price_override,
          is_active: variant.is_active,
        })),
      })
      setImagesText(product.images.map((image) => image.url).join('\n'))
    } else {
      setForm({ ...emptyProduct, category_id: categories[0]?.id ?? 0, variants: [{ ...emptyVariant }] })
      setImagesText('')
    }
  }, [open, product, categories])

  useEffect(() => {
    if (!open || form.category_id !== 0 || categories.length === 0) return
    const firstCategoryId = categories[0].id
    setForm((current) => (current.category_id === 0 ? { ...current, category_id: firstCategoryId } : current))
  }, [open, categories, form.category_id])

  const updateVariant = (index: number, patch: Partial<VariantPayload>) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, i) => (i === index ? { ...variant, ...patch } : variant)),
    }))
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (form.category_id <= 0) {
      notify({ variant: 'error', title: 'Gagal menyimpan produk', description: 'Pilih kategori terlebih dahulu.' })
      return
    }
    setSaving(true)
    try {
      await adminApi.saveProduct(
        { ...form, images: imagesText.split('\n').map((url) => url.trim()).filter(Boolean) },
        product?.id,
      )
      notify({ variant: 'success', title: product ? 'Produk diperbarui.' : 'Produk dibuat.' })
      onSaved()
      onOpenChange(false)
    } catch (error) {
      notify({ variant: 'error', title: 'Gagal menyimpan produk', description: errorMessage(error) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col overflow-hidden p-0">
        <DialogHeader className="mb-0 shrink-0 border-b border-stone-100 bg-white px-6 py-4 pr-12">
          <DialogTitle>{product ? 'Ubah Produk' : 'Tambah Produk Baru'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 thin-scrollbar">
            <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label htmlFor="p-name">Nama produk</Label><Input id="p-name" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div>
              <Label>Kategori</Label>
              <Select value={String(form.category_id)} onValueChange={(value) => setForm({ ...form, category_id: Number(value) })}>
                <SelectTrigger><SelectValue placeholder="Pilih kategori" /></SelectTrigger>
                <SelectContent>{categories.map((category) => <SelectItem key={category.id} value={String(category.id)}>{category.name}</SelectItem>)}</SelectContent>
              </Select>
              {categories.length === 0 && <p className="mt-1 text-xs text-red-700">Belum ada kategori. Tambahkan kategori terlebih dahulu.</p>}
            </div>
            <div>
              <Label>Jenis</Label>
              <Select value={form.gender} onValueChange={(value) => setForm({ ...form, gender: value as ProductPayload['gender'] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="men">Pria</SelectItem>
                  <SelectItem value="women">Wanita</SelectItem>
                  <SelectItem value="unisex">Unisex</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label htmlFor="p-price">Harga dasar (Rp)</Label><Input id="p-price" type="number" min={0} required value={form.base_price} onChange={(e) => setForm({ ...form, base_price: Number(e.target.value) })} /></div>
            <div><Label htmlFor="p-discount">Diskon (%)</Label><Input id="p-discount" type="number" min={0} max={100} value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: Number(e.target.value) })} /></div>
            <div className="sm:col-span-2"><Label htmlFor="p-desc">Deskripsi</Label><Input id="p-desc" required minLength={10} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div><Label htmlFor="p-material">Bahan</Label><Input id="p-material" value={form.material ?? ''} onChange={(e) => setForm({ ...form, material: e.target.value })} /></div>
            <div><Label htmlFor="p-care">Perawatan</Label><Input id="p-care" value={form.care_instructions ?? ''} onChange={(e) => setForm({ ...form, care_instructions: e.target.value })} /></div>
            <div className="sm:col-span-2">
              <Label htmlFor="p-images">URL gambar (satu per baris)</Label>
              <textarea id="p-images" value={imagesText} onChange={(e) => setImagesText(e.target.value)} rows={3} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-accent" placeholder="https://images.unsplash.com/..." />
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} className="accent-accent" /> Tampilkan sebagai unggulan</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="accent-accent" /> Aktifkan produk</label>
          </div>

          <div className="rounded-xl border border-stone-200 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Varian (ukuran & warna)</h3>
              <Button type="button" size="sm" variant="outline" onClick={() => setForm({ ...form, variants: [...form.variants, { ...emptyVariant }] })}>
                <Plus className="h-4 w-4" /> Tambah varian
              </Button>
            </div>
            <div className="mt-3 space-y-3">
              {form.variants.map((variant, index) => (
                <div key={index} className="grid grid-cols-2 gap-2 rounded-lg bg-stone-50 p-3 sm:grid-cols-6">
                  <Input aria-label="SKU" placeholder="SKU" required value={variant.sku} onChange={(e) => updateVariant(index, { sku: e.target.value })} />
                  <Input aria-label="Ukuran" placeholder="Ukuran" required value={variant.size} onChange={(e) => updateVariant(index, { size: e.target.value })} />
                  <Input aria-label="Warna" placeholder="Warna" required value={variant.color} onChange={(e) => updateVariant(index, { color: e.target.value })} />
                  <Input aria-label="Kode warna" placeholder="#000000" value={variant.color_hex} onChange={(e) => updateVariant(index, { color_hex: e.target.value })} />
                    <Input aria-label="Stok" type="number" min={0} required placeholder="Stok" value={variant.stock} onChange={(e) => updateVariant(index, { stock: Number(e.target.value) })} />
                    <div className="flex gap-1">
                      <Input aria-label="Harga khusus" type="number" min={0} placeholder="Harga khusus" value={variant.price_override ?? ''} onChange={(e) => updateVariant(index, { price_override: e.target.value ? Number(e.target.value) : null })} />
                      {variant.id === undefined ? (
                        <Button type="button" variant="ghost" size="icon" className="shrink-0 text-red-600" onClick={() => setForm({ ...form, variants: form.variants.filter((_, i) => i !== index) })} aria-label="Hapus varian baru"><Trash2 className="h-4 w-4" /></Button>
                      ) : (
                        <label className="flex shrink-0 items-center gap-1 text-xs">
                          <input type="checkbox" checked={variant.is_active} onChange={(e) => updateVariant(index, { is_active: e.target.checked })} aria-label={`Aktif varian ${variant.sku}`} className="accent-accent" />
                          Aktif
                        </label>
                      )}
                    </div>

                </div>
              ))}
            </div>
          </div>
          </div>

          <DialogFooter className="mt-0 shrink-0 border-t border-stone-100 bg-white px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
            <Button type="submit" disabled={saving || form.category_id <= 0}>{saving ? 'Menyimpan...' : 'Simpan Produk'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

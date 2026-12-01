import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { adminApi, type CategoryPayload } from '@/services/admin'
import { useUiStore } from '@/store/ui'
import type { Category } from '@/types'
import { errorMessage } from '@/utils/error'

const emptyCategory: CategoryPayload = { name: '', description: '', image_url: '', is_active: true }

export function AdminCategoriesPage() {
  const queryClient = useQueryClient()
  const notify = useUiStore((state) => state.notify)
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories })
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState<CategoryPayload>(emptyCategory)

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] })
    queryClient.invalidateQueries({ queryKey: ['categories'] })
  }

  const save = useMutation({
    mutationFn: () => adminApi.saveCategory(form, editing?.id),
    onSuccess: () => { invalidate(); setOpen(false); notify({ variant: 'success', title: 'Kategori disimpan.' }) },
    onError: (error) => notify({ variant: 'error', title: 'Gagal', description: errorMessage(error) }),
  })

  const remove = useMutation({
    mutationFn: (id: number) => adminApi.deleteCategory(id),
    onSuccess: () => { invalidate(); notify({ variant: 'success', title: 'Kategori dinonaktifkan.' }) },
    onError: (error) => notify({ variant: 'error', title: 'Gagal', description: errorMessage(error) }),
  })

  const openForm = (category?: Category) => {
    setEditing(category ?? null)
    setForm(category ? {
      name: category.name,
      description: category.description ?? '',
      image_url: category.image_url ?? '',
      is_active: category.is_active,
    } : emptyCategory)
    setOpen(true)
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">Katalog</p><h1 className="section-title mt-2">Kategori</h1></div>
        <Button onClick={() => openForm()}><Plus className="h-4 w-4" /> Tambah Kategori</Button>
      </div>

      <div className="surface mt-6 overflow-hidden">
        {categories.isLoading ? (
          <div className="space-y-3 p-5">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : (
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-stone-50 text-[11px] uppercase tracking-wide text-muted">
              <tr><th className="px-4 py-3">Nama</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3">Produk</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {categories.data?.data.map((category) => (
                <tr key={category.id}>
                  <td className="px-4 py-3 font-semibold">{category.name}</td>
                  <td className="px-4 py-3 text-muted">{category.slug}</td>
                  <td className="px-4 py-3">{category.product_count ?? 0}</td>
                  <td className="px-4 py-3">{category.is_active ? 'Aktif' : 'Nonaktif'}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openForm(category)} aria-label="Ubah kategori"><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="text-red-600" onClick={() => remove.mutate(category.id)} aria-label="Hapus kategori"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Ubah Kategori' : 'Tambah Kategori'}</DialogTitle></DialogHeader>
          <form onSubmit={(event) => { event.preventDefault(); save.mutate() }} className="space-y-4">
            <div><Label htmlFor="c-name">Nama</Label><Input id="c-name" required minLength={2} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div>
            <div><Label htmlFor="c-desc">Deskripsi</Label><Input id="c-desc" value={form.description ?? ''} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
            <div><Label htmlFor="c-image">URL gambar</Label><Input id="c-image" value={form.image_url ?? ''} onChange={(event) => setForm({ ...form, image_url: event.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} className="accent-accent" /> Aktif</label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
              <Button type="submit" disabled={save.isPending}>Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

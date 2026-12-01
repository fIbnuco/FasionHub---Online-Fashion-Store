import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowUpDown, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { adminApi } from '@/services/admin'
import { ProductForm } from './ProductForm'
import { useUiStore } from '@/store/ui'
import { formatPrice } from '@/utils/format'
import { errorMessage } from '@/utils/error'
import type { Product } from '@/types'

export function AdminProductsPage() {
  const queryClient = useQueryClient()
  const notify = useUiStore((state) => state.notify)
  const products = useQuery({ queryKey: ['admin', 'products'], queryFn: adminApi.products })
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories })
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [stockProduct, setStockProduct] = useState<Product | null>(null)
  const [stockValues, setStockValues] = useState<Record<number, number>>({})

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })

  const deleteProduct = useMutation({
    mutationFn: (id: number) => adminApi.deleteProduct(id),
    onSuccess: () => { invalidate(); notify({ variant: 'success', title: 'Produk dinonaktifkan.' }) },
    onError: (error) => notify({ variant: 'error', title: 'Gagal', description: errorMessage(error) }),
  })

  const saveStock = useMutation({
    mutationFn: async () => {
      await Promise.all(
        Object.entries(stockValues).map(([id, stock]) => adminApi.updateVariant(Number(id), { stock })),
      )
    },
    onSuccess: () => { invalidate(); setStockProduct(null); notify({ variant: 'success', title: 'Stok diperbarui.' }) },
    onError: (error) => notify({ variant: 'error', title: 'Gagal', description: errorMessage(error) }),
  })

  const openEditor = (product: Product | null) => {
    setEditing(product)
    setFormOpen(true)
  }

  const openStock = (product: Product) => {
    setStockProduct(product)
    setStockValues(
      Object.fromEntries((product.variants ?? []).map((variant) => [variant.id, variant.stock])),
    )
  }

  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Produk',
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            {row.original.images[0] && <img src={row.original.images[0].url} alt="" className="h-11 w-9 rounded object-cover" />}
            <div>
              <p className="text-sm font-semibold">{row.original.name}</p>
              <p className="text-xs text-muted">{row.original.category?.name}</p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'price',
        header: 'Harga',
        cell: ({ row }) => <span className="text-sm">{formatPrice(row.original.price)}</span>,
      },
      {
        id: 'stock',
        header: 'Stok',
        cell: ({ row }) => {
          const total = (row.original.variants ?? []).reduce((sum, variant) => sum + variant.stock, 0)
          return <span className={`text-sm font-semibold ${total < 5 ? 'text-amber-700' : ''}`}>{total} pcs</span>
        },
      },
      {
        id: 'variants',
        header: 'Varian',
        cell: ({ row }) => <span className="text-sm">{row.original.variants?.length ?? 0}</span>,
      },
      {
        accessorKey: 'is_active',
        header: 'Status',
        cell: ({ row }) => (
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${row.original.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
            {row.original.is_active ? 'Aktif' : 'Nonaktif'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        cell: ({ row }) => (
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={() => openStock(row.original)} aria-label="Kelola stok"><ArrowUpDown className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => openEditor(row.original)} aria-label="Ubah produk"><Pencil className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" className="text-red-600" onClick={() => deleteProduct.mutate(row.original.id)} aria-label="Hapus produk"><Trash2 className="h-4 w-4" /></Button>
          </div>
        ),
      },
    ],
    [deleteProduct],
  )

  const table = useReactTable({
    data: products.data?.data ?? [],
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  })

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">Katalog</p><h1 className="section-title mt-2">Produk & Stok</h1></div>
        <Button onClick={() => openEditor(null)}><Plus className="h-4 w-4" /> Tambah Produk</Button>
      </div>

      <div className="surface mt-6 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-stone-100 px-4 py-3">
          <Search className="h-4 w-4 text-stone-400" />
          <Input value={globalFilter} onChange={(event) => setGlobalFilter(event.target.value)} placeholder="Cari produk..." className="h-9 border-0 px-0 focus-visible:ring-0" />
        </div>
        {products.isLoading ? (
          <div className="space-y-3 p-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : products.isError ? (
          <p className="p-5 text-sm text-red-700">{errorMessage(products.error)}</p>
        ) : (
          <div className="thin-scrollbar overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-stone-50 text-[11px] uppercase tracking-wide text-muted">
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id}>
                    {group.headers.map((header) => (
                      <th key={header.id} className="px-4 py-3 font-semibold">
                        {header.isPlaceholder ? null : (
                          <button type="button" className="flex items-center gap-1" onClick={header.column.getToggleSortingHandler()}>
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-stone-100">
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-stone-50/60">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {table.getRowModel().rows.length === 0 && <p className="p-6 text-center text-sm text-muted">Tidak ada produk yang cocok.</p>}
          </div>
        )}
      </div>

      <ProductForm
        open={formOpen}
        onOpenChange={setFormOpen}
        product={editing}
        categories={categories.data?.data ?? []}
        onSaved={invalidate}
      />

      <Dialog open={Boolean(stockProduct)} onOpenChange={(open) => !open && setStockProduct(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Kelola Stok — {stockProduct?.name}</DialogTitle></DialogHeader>
          <div className="space-y-2">
            {stockProduct?.variants?.map((variant) => (
              <div key={variant.id} className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 p-3">
                <div><p className="text-sm font-semibold">{variant.size} / {variant.color}</p><p className="text-xs text-muted">{variant.sku}</p></div>
                <Input type="number" min={0} className="w-24" value={stockValues[variant.id] ?? 0} onChange={(event) => setStockValues({ ...stockValues, [variant.id]: Number(event.target.value) })} />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStockProduct(null)}>Batal</Button>
            <Button onClick={() => saveStock.mutate()} disabled={saveStock.isPending}>Simpan Stok</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

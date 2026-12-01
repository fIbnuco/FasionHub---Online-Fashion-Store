import type { ReactNode } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProductForm } from '@/pages/admin/ProductForm'
import type { Category, Product } from '@/types'

const { saveProductMock } = vi.hoisted(() => ({
  saveProductMock: vi.fn(),
}))

vi.mock('@/services/admin', () => ({
  adminApi: {
    saveProduct: saveProductMock,
  },
}))

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open }: { children: ReactNode; open: boolean }) => (open ? <div>{children}</div> : null),
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
}))

const categories: Category[] = [
  {
    id: 3,
    name: 'Jaket',
    slug: 'jaket',
    description: null,
    image_url: null,
    is_active: true,
  },
]

const product: Product = {
  id: 12,
  name: 'Jaket Denim Pria',
  slug: 'jaket-denim-pria',
  description: 'Jaket denim potongan boxy dengan lima saku dan kancing logam.',
  material: '100% Cotton Denim',
  care_instructions: 'Cuci mesin 30°C.',
  gender: 'men',
  base_price: 450000,
  discount_percent: 10,
  price: 405000,
  is_featured: true,
  is_active: true,
  category: categories[0],
  images: [{ id: 5, url: 'https://images.unsplash.com/photo-old', alt_text: null, sort_order: 0 }],
  variants: [
    {
      id: 77,
      product_id: 12,
      sku: 'FH-JKT-HIT-M',
      size: 'M',
      color: 'Hitam',
      color_hex: '#111111',
      stock: 5,
      price_override: null,
      price: 405000,
      is_active: true,
    },
  ],
}

describe('ProductForm', () => {
  beforeEach(() => {
    saveProductMock.mockReset()
    saveProductMock.mockResolvedValue({ data: product })
  })

  it('mengirim id varian lama dan tidak menawarkan hapus varian tersimpan', async () => {
    render(
      <ProductForm
        open
        onOpenChange={vi.fn()}
        product={product}
        categories={categories}
        onSaved={vi.fn()}
      />,
    )

    expect(screen.getByRole('checkbox', { name: 'Aktif varian FH-JKT-HIT-M' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Hapus varian baru' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /simpan produk/i }))

    await waitFor(() => expect(saveProductMock).toHaveBeenCalledTimes(1))
    const [payload, productId] = saveProductMock.mock.calls[0]
    expect(productId).toBe(12)
    expect(payload.variants[0]).toMatchObject({
      id: 77,
      sku: 'FH-JKT-HIT-M',
      size: 'M',
      color: 'Hitam',
    })
  })

  it('menonaktifkan simpan dan tidak mengirim payload tanpa kategori', () => {
    render(
      <ProductForm
        open
        onOpenChange={vi.fn()}
        product={null}
        categories={[]}
        onSaved={vi.fn()}
      />,
    )

    expect(screen.getByText(/belum ada kategori/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /simpan produk/i })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: /simpan produk/i }))
    expect(saveProductMock).not.toHaveBeenCalled()
  })

  it('mengisi kategori saat data datang tanpa mereset input yang sudah diketik', async () => {
    const view = render(
      <ProductForm
        open
        onOpenChange={vi.fn()}
        product={null}
        categories={[]}
        onSaved={vi.fn()}
      />,
    )

    fireEvent.change(screen.getByLabelText('Nama produk'), { target: { value: 'Kemeja Baru' } })
    fireEvent.change(screen.getByLabelText('Deskripsi'), { target: { value: 'Kemeja baru dengan bahan linen.' } })
    fireEvent.change(screen.getByLabelText('SKU'), { target: { value: 'NEW-KMJ-001' } })

    view.rerender(
      <ProductForm
        open
        onOpenChange={vi.fn()}
        product={null}
        categories={categories}
        onSaved={vi.fn()}
      />,
    )

    await waitFor(() => expect(screen.getByRole('button', { name: /simpan produk/i })).not.toBeDisabled())
    expect(screen.getByLabelText('Nama produk')).toHaveValue('Kemeja Baru')

    fireEvent.click(screen.getByRole('button', { name: /simpan produk/i }))

    await waitFor(() => expect(saveProductMock).toHaveBeenCalledTimes(1))
    expect(saveProductMock.mock.calls[0][0]).toMatchObject({
      category_id: 3,
      name: 'Kemeja Baru',
      description: 'Kemeja baru dengan bahan linen.',
      variants: [{ sku: 'NEW-KMJ-001' }],
    })
  })
})

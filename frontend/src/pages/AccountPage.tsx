import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MapPin, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { authApi, type AddressPayload } from '@/services/auth'
import { useAuthStore } from '@/store/auth'
import { useUiStore } from '@/store/ui'
import type { Address } from '@/types'
import { errorMessage } from '@/utils/error'

const emptyAddress: AddressPayload = {
  label: 'Rumah',
  recipient_name: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  postal_code: '',
  detail: '',
  is_default: false,
}

export function AccountPage() {
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const notify = useUiStore((state) => state.notify)
  const [fullName, setFullName] = useState(user?.full_name ?? '')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Address | null>(null)
  const [form, setForm] = useState<AddressPayload>(emptyAddress)

  useEffect(() => { setFullName(user?.full_name ?? '') }, [user?.full_name])

  const addresses = useQuery({ queryKey: ['addresses'], queryFn: authApi.addresses })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['addresses'] })

  const profile = useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: (response) => { setUser(response.data); notify({ variant: 'success', title: 'Profil diperbarui.' }) },
    onError: (error) => notify({ variant: 'error', title: 'Gagal', description: errorMessage(error) }),
  })

  const saveAddress = useMutation({
    mutationFn: () =>
      editing
        ? authApi.updateAddress(editing.id, form)
        : authApi.createAddress(form),
    onSuccess: () => {
      invalidate()
      setOpen(false)
      setEditing(null)
      setForm(emptyAddress)
      notify({ variant: 'success', title: 'Alamat disimpan.' })
    },
    onError: (error) => notify({ variant: 'error', title: 'Gagal', description: errorMessage(error) }),
  })

  const deleteAddress = useMutation({
    mutationFn: (id: number) => authApi.deleteAddress(id),
    onSuccess: () => { invalidate(); notify({ variant: 'success', title: 'Alamat dihapus.' }) },
    onError: (error) => notify({ variant: 'error', title: 'Gagal', description: errorMessage(error) }),
  })

  const openForm = (address?: Address) => {
    setEditing(address ?? null)
    setForm(address
      ? {
          label: address.label,
          recipient_name: address.recipient_name,
          phone: address.phone,
          province: address.province,
          city: address.city,
          district: address.district,
          postal_code: address.postal_code,
          detail: address.detail,
          is_default: address.is_default,
        }
      : emptyAddress)
    setOpen(true)
  }

  return (
    <div className="container-page py-10">
      <p className="eyebrow">Akun Saya</p>
      <h1 className="section-title mt-2">Profil & Alamat</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="surface p-6">
          <div className="flex items-center gap-2">
            <UserRound className="h-5 w-5 text-accent" />
            <h2 className="font-display text-lg font-semibold">Data profil</h2>
          </div>
          <form
            className="mt-5 space-y-4"
            onSubmit={(event) => { event.preventDefault(); profile.mutate(fullName) }}
          >
            <div><Label htmlFor="name">Nama lengkap</Label><Input id="name" required minLength={2} value={fullName} onChange={(event) => setFullName(event.target.value)} /></div>
            <div><Label>Email</Label><Input value={user?.email ?? ''} disabled /></div>
            <div><Label>Role</Label><Input value={user?.role ?? ''} disabled /></div>
            <Button type="submit" disabled={profile.isPending}>Simpan Perubahan</Button>
          </form>
        </section>

        <section className="surface p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-semibold">Alamat pengiriman</h2>
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" onClick={() => openForm()}><Plus className="h-4 w-4" /> Tambah</Button>
              </DialogTrigger>
              <DialogContent className="max-w-xl">
                <DialogHeader>
                  <DialogTitle>{editing ? 'Ubah Alamat' : 'Tambah Alamat Baru'}</DialogTitle>
                </DialogHeader>
                <form
                  onSubmit={(event) => { event.preventDefault(); saveAddress.mutate() }}
                  className="grid gap-4 sm:grid-cols-2"
                >
                  <div><Label htmlFor="a-label">Label</Label><Input id="a-label" required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></div>
                  <div><Label htmlFor="a-recipient">Nama penerima</Label><Input id="a-recipient" required value={form.recipient_name} onChange={(e) => setForm({ ...form, recipient_name: e.target.value })} /></div>
                  <div><Label htmlFor="a-phone">Telepon</Label><Input id="a-phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                  <div><Label htmlFor="a-province">Provinsi</Label><Input id="a-province" required value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} /></div>
                  <div><Label htmlFor="a-city">Kota</Label><Input id="a-city" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                  <div><Label htmlFor="a-district">Kecamatan</Label><Input id="a-district" required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></div>
                  <div><Label htmlFor="a-postal">Kode pos</Label><Input id="a-postal" required value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} /></div>
                  <label className="flex items-end gap-2 pb-2 text-sm">
                    <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} className="accent-accent" />
                    Jadikan alamat utama
                  </label>
                  <div className="sm:col-span-2"><Label htmlFor="a-detail">Alamat lengkap</Label><Input id="a-detail" required value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} /></div>
                  <DialogFooter className="sm:col-span-2">
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
                    <Button type="submit" disabled={saveAddress.isPending}>Simpan Alamat</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="mt-5 space-y-3">
            {addresses.isLoading && Array.from({ length: 2 }, (_, index) => <Skeleton key={index} className="h-24 w-full" />)}
            {addresses.data?.data.length === 0 && <p className="text-sm text-muted">Belum ada alamat tersimpan.</p>}
            {addresses.data?.data.map((address) => (
              <div key={address.id} className="rounded-xl border border-stone-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      {address.label} {address.is_default && <Badge variant="neutral">Utama</Badge>}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {address.recipient_name} · {address.phone}<br />
                      {address.detail}, {address.district}, {address.city}, {address.province} {address.postal_code}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openForm(address)} aria-label="Ubah alamat"><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="text-red-600" onClick={() => deleteAddress.mutate(address.id)} aria-label="Hapus alamat"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

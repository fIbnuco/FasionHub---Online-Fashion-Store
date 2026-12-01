import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-display text-7xl font-bold text-accent">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-sm text-muted">Alamat yang Anda buka tidak tersedia.</p>
      <Button asChild className="mt-6"><Link to="/">Kembali ke Beranda</Link></Button>
    </div>
  )
}

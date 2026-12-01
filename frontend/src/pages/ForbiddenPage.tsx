import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function ForbiddenPage() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center text-center">
      <ShieldAlert className="h-12 w-12 text-accent" />
      <h1 className="mt-5 font-display text-2xl font-semibold">Akses ditolak</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">Halaman ini hanya dapat diakses oleh administrator FashionHub.</p>
      <Button asChild className="mt-6"><Link to="/">Kembali ke Beranda</Link></Button>
    </div>
  )
}

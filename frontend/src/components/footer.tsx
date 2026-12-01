import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Instagram, Mail, MapPin, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useUiStore } from '@/store/ui'

export function Footer() {
  const [email, setEmail] = useState('')
  const notify = useUiStore((state) => state.notify)

  return (
    <footer className="mt-20 border-t border-stone-200 bg-white">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link to="/" className="font-display text-2xl font-bold">
            Fashion<span className="text-accent">Hub</span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
            Koleksi pakaian pria dan wanita dengan desain minimalis, bahan pilihan, dan harga yang bersahabat.
          </p>
          <div className="mt-5 flex gap-2 text-muted">
            <Instagram className="h-4 w-4" />
            <span className="text-xs">@fashionhub.id</span>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold">Belanja</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li><Link to="/catalog" className="hover:text-accent">Semua Produk</Link></li>
            <li><Link to="/catalog?gender=men" className="hover:text-accent">Koleksi Pria</Link></li>
            <li><Link to="/catalog?gender=women" className="hover:text-accent">Koleksi Wanita</Link></li>
            <li><Link to="/cart" className="hover:text-accent">Keranjang</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold">Bantuan</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li><Link to="/account" className="hover:text-accent">Akun Saya</Link></li>
            <li><Link to="/orders" className="hover:text-accent">Lacak Pesanan</Link></li>
            <li><Link to="/register" className="hover:text-accent">Cara Berbelanja</Link></li>
          </ul>
          <div className="mt-5 space-y-2 text-xs text-muted">
            <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> Jakarta Selatan, Indonesia</p>
            <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /> 0812-3456-7890</p>
            <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /> hello@fashionhub.local</p>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold">Surat kabar mode</h4>
          <p className="mt-3 text-sm text-muted">Dapatkan info koleksi baru dan promo lebih awal.</p>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              if (!email.trim()) return
              notify({
                variant: 'info',
                title: 'Terima kasih!',
                description: 'Form newsletter ini belum terhubung ke backend pada versi awal.',
              })
              setEmail('')
            }}
          >
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email Anda"
              aria-label="Email newsletter"
              className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-accent"
            />
            <Button type="submit" size="icon" className="h-10 w-10 shrink-0" aria-label="Kirim email">
              <Mail className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
      <div className="border-t border-stone-100 py-5 text-center text-xs text-muted">
        © {new Date().getFullYear()} FashionHub. Dibangun untuk demo full-stack React + Flask.
      </div>
    </footer>
  )
}

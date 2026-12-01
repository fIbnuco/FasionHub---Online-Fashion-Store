import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  UserRound,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth, useAuthActions } from '@/hooks/useAuth'
import { selectCartCount, useCartStore } from '@/store/cart'
import { cn } from '@/utils/cn'

const navItems = [
  { to: '/', label: 'Beranda' },
  { to: '/catalog?gender=men', label: 'Pria', match: '/catalog' },
  { to: '/catalog?gender=women', label: 'Wanita', match: '/catalog' },
  { to: '/catalog', label: 'Semua Produk', exact: true },
]

export function Header() {
  const navigate = useNavigate()
  const location = useLocation()
  const [term, setTerm] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, isAdmin } = useAuth()
  const { logout } = useAuthActions()
  const cartCount = useCartStore(selectCartCount)

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault()
    const query = term.trim()
    navigate(query ? `/catalog?search=${encodeURIComponent(query)}` : '/catalog')
    setMobileOpen(false)
  }

  const navClassName = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative py-1 text-sm font-medium transition hover:text-accent',
      isActive ? 'text-accent' : 'text-stone-700',
    )

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-canvas/95 backdrop-blur">
      <div className="bg-ink py-1.5 text-center text-[11px] font-medium tracking-wide text-white/90">
        Gratis ongkir untuk pesanan di atas Rp 500.000 · Koleksi baru tiap minggu
      </div>
      <div className="container-page flex h-16 items-center gap-4 lg:h-20">
        <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka menu">
              <Menu className="h-5 w-5" />
            </Button>
          </DialogTrigger>
          <DialogContent className="left-0 top-0 h-full max-h-full w-[82%] max-w-xs translate-x-0 translate-y-0 rounded-none p-6">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">FashionHub</DialogTitle>
              <DialogDescription>Jelajahi koleksi terbaru kami.</DialogDescription>
            </DialogHeader>
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-stone-100"
                >
                  {item.label}
                </Link>
              ))}
              {isAdmin && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-stone-100">
                  Dashboard Admin
                </Link>
              )}
            </nav>
            <form onSubmit={submitSearch} className="mt-6">
              <div className="flex items-center gap-2 rounded-lg border border-stone-300 px-3">
                <Search className="h-4 w-4 text-stone-400" />
                <input
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder="Cari produk..."
                  className="h-10 w-full bg-transparent text-sm outline-none"
                />
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Link to="/" className="shrink-0 font-display text-xl font-bold tracking-tight sm:text-2xl">
          Fashion<span className="text-accent">Hub</span>
        </Link>

        <nav className="ml-6 hidden items-center gap-7 lg:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.exact}
              className={navClassName}
              {...(item.match ? { 'data-match': item.match } : {})}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <form onSubmit={submitSearch} className="ml-auto hidden w-full max-w-xs md:block">
          <div className="flex h-10 items-center gap-2 rounded-full border border-stone-300 bg-white px-4 focus-within:border-accent">
            <Search className="h-4 w-4 shrink-0 text-stone-400" />
            <input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Cari kaos, jaket, dress..."
              aria-label="Cari produk"
              className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Akun">
                <UserRound className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {user ? (
                <>
                  <div className="px-3 py-2">
                    <p className="text-sm font-semibold">{user.full_name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate('/account')}>
                    <UserRound className="h-4 w-4" /> Profil Saya
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate('/orders')}>
                    <Package className="h-4 w-4" /> Pesanan Saya
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem onSelect={() => navigate('/admin')}>
                      <LayoutDashboard className="h-4 w-4" /> Dashboard Admin
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-red-600 data-[highlighted]:bg-red-50"
                    onSelect={() => logout.mutate(undefined, { onSuccess: () => navigate('/') })}
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem
                    onSelect={() =>
                      navigate('/login', {
                        state: { from: `${location.pathname}${location.search}${location.hash}` },
                      })
                    }
                  >
                    <UserRound className="h-4 w-4" /> Login
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate('/register')}>
                    Buat Akun Baru
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <Link to="/cart" className="relative" aria-label={`Keranjang, ${cartCount} item`}>
            <Button variant="ghost" size="icon">
              <ShoppingBag className="h-5 w-5" />
            </Button>
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  )
}

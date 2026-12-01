import { NavLink, Outlet } from 'react-router-dom'
import { Boxes, ClipboardList, LayoutDashboard, Tags, Users } from 'lucide-react'
import { Header } from '@/components/header'
import { Toaster } from '@/components/toaster'
import { cn } from '@/utils/cn'

const links = [
  { to: '/admin', label: 'Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Produk & Stok', icon: Boxes },
  { to: '/admin/categories', label: 'Kategori', icon: Tags },
  { to: '/admin/orders', label: 'Pesanan', icon: ClipboardList },
  { to: '/admin/users', label: 'Pelanggan', icon: Users },
]

export function AdminLayout() {
  return (
    <div className="min-h-screen bg-stone-50">
      <Header />
      <div className="container-page flex flex-col gap-6 py-8 lg:flex-row">
        <aside className="lg:w-60 lg:shrink-0">
          <div className="mb-4 hidden lg:block">
            <p className="eyebrow">Dashboard</p>
            <h1 className="font-display text-2xl font-semibold">Administrasi Toko</h1>
          </div>
          <nav className="thin-scrollbar flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                    isActive ? 'bg-ink text-white' : 'text-stone-600 hover:bg-white hover:text-ink',
                  )
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <section className="min-w-0 flex-1">
          <Outlet />
        </section>
      </div>
      <Toaster />
    </div>
  )
}
